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
    Panel splash;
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
        ShowSplash();
        Shown += async (s,e) => {
            try { await Start(); }
            catch(Exception ex) {
                if(!verify) MessageBox.Show("MechFEM requires Microsoft Edge WebView2 Runtime.\n"+ex.Message,Text);
                Environment.ExitCode=1; Close();
            }
        };
    }

    // A native splash is visible while the local WebView runtime initializes.
    // No network access or artificial delay is needed.
    void ShowSplash() {
        var navy=System.Drawing.Color.FromArgb(16,34,49);
        var gold=System.Drawing.Color.FromArgb(226,191,127);
        splash=new Panel{Dock=DockStyle.Fill,BackColor=navy};
        var center=new TableLayoutPanel{Dock=DockStyle.Fill,ColumnCount=3,RowCount=5,BackColor=navy};
        center.ColumnStyles.Add(new ColumnStyle(SizeType.Percent,25));
        center.ColumnStyles.Add(new ColumnStyle(SizeType.Percent,50));
        center.ColumnStyles.Add(new ColumnStyle(SizeType.Percent,25));
        center.RowStyles.Add(new RowStyle(SizeType.Percent,50));
        center.RowStyles.Add(new RowStyle(SizeType.Absolute,72));
        center.RowStyles.Add(new RowStyle(SizeType.Absolute,40));
        center.RowStyles.Add(new RowStyle(SizeType.Absolute,8));
        center.RowStyles.Add(new RowStyle(SizeType.Percent,50));
        var title=new Label{Text="MechFEM",Dock=DockStyle.Fill,TextAlign=System.Drawing.ContentAlignment.MiddleCenter,
            Font=new System.Drawing.Font("Segoe UI",30,System.Drawing.FontStyle.Bold),ForeColor=gold};
        var caption=new Label{Text="Computational Mechanics · Finite Element Analysis",Dock=DockStyle.Fill,
            TextAlign=System.Drawing.ContentAlignment.MiddleCenter,ForeColor=System.Drawing.Color.White};
        var progress=new ProgressBar{Dock=DockStyle.Fill,Style=ProgressBarStyle.Marquee,MarqueeAnimationSpeed=28};
        center.Controls.Add(title,1,1); center.Controls.Add(caption,1,2); center.Controls.Add(progress,1,3);
        splash.Controls.Add(center); Controls.Add(splash); splash.BringToFront();
    }

    static string DownloadExtension(string path) {
        switch(Path.GetExtension(path).ToLowerInvariant()) {
            case ".csv": case ".docx": case ".xlsx": case ".mfem": case ".json":
            case ".dxf": case ".inp": return Path.GetExtension(path).ToLowerInvariant();
            default: return ".json";
        }
    }

    async Task Start() {
        if(verify && (DownloadExtension("mesh.DXF")!=".dxf" || DownloadExtension("model.INP")!=".inp" ||
            DownloadExtension("project.mfem")!=".mfem" || DownloadExtension("unknown.exe")!=".json"))
            throw new InvalidDataException("Download extension verification failed");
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
                    var ext=DownloadExtension(e.ResultFilePath);
                    using(var dlg=new SaveFileDialog { FileName="MechFEM"+ext,Filter="MechFEM |*"+ext }) {
                        var op=e.DownloadOperation;
                        var uri=new System.Web.Script.Serialization.JavaScriptSerializer().Serialize(op.Uri);
                        Action<bool> finish=ok=>{
                            if(!IsDisposed && (ext==".mfem" || ext==".json"))
                                web.ExecuteScriptAsync("window.projectFinished("+uri+","+(ok?"true":"false")+")");
                        };
                        if(dlg.ShowDialog(this)==DialogResult.OK) {
                            e.ResultFilePath=dlg.FileName;
                            e.Handled=true;
                            op.StateChanged += (sender, args)=>{
                                if(op.State!=CoreWebView2DownloadState.InProgress)
                                    finish(op.State==CoreWebView2DownloadState.Completed);
                            };
                        } else { e.Cancel=true; finish(false); }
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
            if(e.WebMessageAsJson=="\"pdf\""){
                bool ok=false;
                if(verify) {
                    var path=Path.Combine(Path.GetTempPath(),"MechFEM-"+Guid.NewGuid().ToString("N")+".pdf");
                    try {
                        var settings=env.CreatePrintSettings();
                        settings.ShouldPrintBackgrounds=true;
                        settings.ShouldPrintHeaderAndFooter=false;
                        settings.PageWidth=8.2677;
                        settings.PageHeight=11.6929;
                        ok=await web.PrintToPdfAsync(path,settings);
                        if(ok) {
                            using(var file=File.OpenRead(path)) {
                                var header=new byte[5];
                                ok=file.Length>1024 && file.Read(header,0,header.Length)==5
                                    && Encoding.ASCII.GetString(header)=="%PDF-";
                            }
                        }
                    } catch { ok=false; }
                    finally { try { File.Delete(path); } catch {} }
                    if(!IsDisposed) await web.ExecuteScriptAsync("window.nativePdfResult="+(ok?"true":"false")+";window.pdfFinished(window.nativePdfResult)");
                    return;
                }
                try {
                    using(var dlg=new SaveFileDialog {FileName="MechFEM-report.pdf",Filter="PDF |*.pdf"}) {
                        if(dlg.ShowDialog(this)==DialogResult.OK) {
                            var settings=env.CreatePrintSettings();
                            settings.ShouldPrintBackgrounds=true;
                            settings.ShouldPrintHeaderAndFooter=false;
                            settings.PageWidth=8.2677;
                            settings.PageHeight=11.6929;
                            ok=await web.PrintToPdfAsync(dlg.FileName,settings);
                        }
                    }
                } catch { ok=false; }
                if(!IsDisposed)await web.ExecuteScriptAsync(ok?"window.pdfFinished(true)":"window.pdfFinished(false)");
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
            var timer=new Timer{Interval=60000};
            timer.Tick+=(s,e)=>{timer.Stop(); Close();};
            timer.Start();
        }
        web.NavigationCompleted += (s,e)=>{
            if(e.IsSuccess && splash!=null) {
                Controls.Remove(splash); splash.Dispose(); splash=null;
                panel.BringToFront();
            }
        };
        web.Navigate(origin+"studio.html"+(verify?"?check=1":""));
    }

    Process worker;
    readonly object gate=new object();
    volatile bool exiting;

    protected override void OnFormClosed(FormClosedEventArgs e) {
        exiting=true;
        lock(gate) { StopEngine(); }
        base.OnFormClosed(e);
    }

    void StopEngine() {
        if(worker==null)return;
        try { worker.StandardInput.Close(); } catch {}
        try { if(!worker.WaitForExit(300))worker.Kill(); } catch {}
        worker.Dispose();
        worker=null;
    }

    string RunEngine(string input) {
        if(input.Length>6000000)throw new InvalidDataException();
        Process p;
        lock(gate) {
            if(exiting)throw new OperationCanceledException();
            if(worker==null || worker.HasExited) {
                StopEngine();
                worker=Process.Start(new ProcessStartInfo(Path.Combine(root,"Dynamics","Dynamics.exe"),"--worker"){
                    UseShellExecute=false,CreateNoWindow=true,RedirectStandardInput=true,RedirectStandardOutput=true
                });
            }
            p=worker;
        }
        try {
            // WebView2 serializes messages as JSON. Compact whitespace outside strings.
            var bytes=Encoding.UTF8.GetBytes(input.Replace("\r","").Replace("\n","")+"\n");
            var response=p.StandardOutput.ReadLineAsync();
            var stream=p.StandardInput.BaseStream;
            stream.Write(bytes,0,bytes.Length);
            stream.Flush();
            if(!response.Wait(90000)||String.IsNullOrEmpty(response.Result))throw new TimeoutException();
            return response.Result;
        } catch {
            lock(gate) { StopEngine(); }
            throw;
        }
    }
}
