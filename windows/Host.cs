using System;
using System.Diagnostics;
using System.IO;
using System.Text;
using System.Threading.Tasks;
using System.Windows.Forms;
using Microsoft.Web.WebView2.Core;
using Microsoft.Web.WebView2.WinForms;

class MechFEM : Form {
    readonly WebView2 panel = new WebView2();
    readonly string root = AppDomain.CurrentDomain.BaseDirectory;
    readonly bool verify;
    bool busy;
    const string origin = "https://mechfem.invalid/";

    [System.Runtime.InteropServices.DllImport("user32.dll")]
    static extern bool SetProcessDPIAware();

    [STAThread]
    static int Main(string[] args) {
        SetProcessDPIAware();
        Application.EnableVisualStyles();
        Application.SetCompatibleTextRenderingDefault(false);
        var app = new MechFEM(args.Length==1 && args[0]=="--self-test");
        Application.Run(app);
        return Environment.ExitCode;
    }

    MechFEM(bool test) {
        verify = test;
        Text = "MechFEM";
        Icon = System.Drawing.Icon.ExtractAssociatedIcon(Application.ExecutablePath);
        Width=1400; Height=920;
        MinimumSize = new System.Drawing.Size(960,680);
        if(test){ShowInTaskbar=false;Opacity=0;} else WindowState=FormWindowState.Maximized;
        panel.Dock = DockStyle.Fill;
        Controls.Add(panel);
        Shown += async (s,e) => {
            try { await Start(); }
            catch(Exception ex) {
                if(!verify) MessageBox.Show("MechFEM requires Microsoft Edge WebView2 Runtime.\n"+ex.Message,Text);
                Environment.ExitCode=1; Close();
            }
        };
    }

    async Task Start() {
        string user = Path.Combine(Environment.GetFolderPath(Environment.SpecialFolder.LocalApplicationData),"MechFEM","Profile");
        var env = await CoreWebView2Environment.CreateAsync(null,user);
        await panel.EnsureCoreWebView2Async(env);
        var web = panel.CoreWebView2;
        web.SetVirtualHostNameToFolderMapping("mechfem.invalid",Path.Combine(root,"ui"),CoreWebView2HostResourceAccessKind.DenyCors);
        web.Settings.AreDevToolsEnabled=false;
        web.Settings.AreDefaultContextMenusEnabled=false;
        web.Settings.IsStatusBarEnabled=false;
        web.Settings.IsZoomControlEnabled=true;
        web.NewWindowRequested += (s,e)=>e.Handled=true;
        web.NavigationStarting += (s,e)=>{ if (!e.Uri.StartsWith(origin,StringComparison.Ordinal)) e.Cancel=true; };
        web.DownloadStarting += (s,e)=> {
            var wait=e.GetDeferral();
            BeginInvoke(new Action(()=>{
                try {
                    var ext=Path.GetExtension(e.ResultFilePath).ToLowerInvariant();
                    if(ext!=".csv") ext=".json";
                    using(var dlg=new SaveFileDialog { FileName="MechFEM"+ext,Filter="MechFEM |*"+ext }) {
                        if(dlg.ShowDialog(this)==DialogResult.OK) {e.ResultFilePath=dlg.FileName;e.Handled=true;}
                        else e.Cancel=true;
                    }
                } finally { wait.Complete(); }
            }));
        };
        web.WebMessageReceived += async (s,e)=>{

            if(!e.Source.StartsWith(origin,StringComparison.Ordinal))return;
            if(verify && e.WebMessageAsJson=="\"verified\"") { Environment.ExitCode=0;Close();return; }
            if(verify && e.WebMessageAsJson.StartsWith("\"failed")){Environment.ExitCode=3;Close();return;}
            // Only fixed destinations exposed by the welcome and support views.
            string destination = null;
            switch (e.WebMessageAsJson) {
                case "\"repo\"": destination = "https://github.com/revengeramh/MechFEM"; break;
                case "\"email\"": destination = "mailto:amirmasoodhadi@gmail.com"; break;
                case "\"telegram\"": destination = "https://t.me/masterofanything"; break;
                case "\"issues\"": destination = "https://github.com/revengeramh/MechFEM/issues"; break;
            }
            if(destination!=null) {
                if(!verify) {
                    try { Process.Start(new ProcessStartInfo(destination){UseShellExecute=true}); }
                    catch { MessageBox.Show(this,destination,Text); }
                }
                return;
            }
            if(busy)return;
            busy=true;
            string result;
            string payload=e.WebMessageAsJson;
            try {
                var parser=new System.Web.Script.Serialization.JavaScriptSerializer {MaxJsonLength=6000000};
                var args=parser.Deserialize<System.Collections.Generic.Dictionary<string,object>>(payload);
                if ((string)args["action"]=="ocr") {
                    result=await LocalReader.Read((string)args["image"]);
                } else {
                    result=await Task.Run(()=>RunEngine(payload));
                }
            }
            catch { result="{\"error\":\"invalid\"}"; }
            busy=false;
            if(!IsDisposed)web.PostWebMessageAsJson(result);
        };
        if(verify){
            Environment.ExitCode=2;
            var timer=new Timer{Interval=30000};
            timer.Tick+=(s,e)=>{timer.Stop(); Close();};
            timer.Start();
        }
        web.Navigate(origin+"studio.html"+(verify?"?check=1":""));
    }

    string RunEngine(string input) {
        if(input.Length>6000000)throw new InvalidDataException();
        var info = new ProcessStartInfo(Path.Combine(root,"Dynamics","Dynamics.exe")){
            UseShellExecute=false, CreateNoWindow=true, RedirectStandardInput=true, RedirectStandardOutput=true
        };
        using(var p=Process.Start(info)){
            var response=p.StandardOutput.ReadToEndAsync();
            using(var stream=p.StandardInput.BaseStream){
                byte[] bytes=Encoding.UTF8.GetBytes(input);
                stream.Write(bytes,0,bytes.Length);
            }
            if(!p.WaitForExit(90000)){p.Kill();throw new TimeoutException();}
            if(p.ExitCode!=0||response.Result.Trim().Length==0)throw new InvalidDataException();
            return response.Result.Trim();
        }
    }
}
