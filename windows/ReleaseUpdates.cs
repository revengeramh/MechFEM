using System;
using System.Collections;
using System.Collections.Generic;
using System.IO;
using System.Net;
using System.Security.Cryptography;
using System.Text;
using System.Text.RegularExpressions;
using System.Threading;
using System.Web.Script.Serialization;

// Read-only public release lookup, followed by an explicitly requested,
// checksum-verified installer download. Never executes an installer.
static class ReleaseUpdates {
    const string api="https://api.github.com/repos/revengeramh/MechFEM/releases?per_page=50";
    const string releaseBase="https://github.com/revengeramh/MechFEM/releases/download/";
    const string installer="MechFEM-Setup.exe";
    const string sums="SHA256SUMS.txt";
    const string stablePattern=@"^windows-v([0-9]{1,5}\.[0-9]{1,5}\.[0-9]{1,5})$";

    static Version TagVersion(string tag) {
        var m=Regex.Match(tag??"",stablePattern);
        Version v;
        return m.Success && Version.TryParse(m.Groups[1].Value,out v)?v:null;
    }

    static string CurrentVersion(string root) {
        var text=File.ReadAllText(Path.Combine(root,"ui","version.js"),Encoding.UTF8);
        var m=Regex.Match(text,@"const APP_VERSION = ""([0-9]+\.[0-9]+\.[0-9]+(?:(?:a|b|rc)[0-9]+)?)"";");
        if(!m.Success)throw new InvalidDataException("Installed version is not readable");
        return m.Groups[1].Value;
    }

    static object Value(Dictionary<string,object> d,string key) {
        object value;
        return d!=null&&d.TryGetValue(key,out value)?value:null;
    }

    public static string LatestWindowsTag(string json,string installed) {
        var m=Regex.Match(installed??"", @"^([0-9]+\.[0-9]+\.[0-9]+)((?:a|b|rc)[0-9]+)?$");
        Version current;
        if(!m.Success||!Version.TryParse(m.Groups[1].Value,out current))throw new InvalidDataException("Invalid installed version");
        bool pre=m.Groups[2].Success;
        var serializer=new JavaScriptSerializer {MaxJsonLength=4*1024*1024};
        var rows=serializer.DeserializeObject(json) as object[];
        if(rows==null)throw new InvalidDataException("Invalid release list");
        string best=null;Version bestVersion=null;
        foreach(var row in rows) {
            var r=row as Dictionary<string,object>;
            if(!Object.Equals(Value(r,"draft"),false)||!Object.Equals(Value(r,"prerelease"),false))continue;
            var tag=Value(r,"tag_name") as string;var v=TagVersion(tag);
            if(v==null||v<current||(!pre&&v==current)||(bestVersion!=null&&v<=bestVersion))continue;
            var assets=Value(r,"assets") as IEnumerable;
            if(assets==null)continue;
            var names=new HashSet<string>();
            foreach(var asset in assets) {
                var name=Value(asset as Dictionary<string,object>,"name") as string;
                if(name!=null)names.Add(name);
            }
            if(names.Contains(installer)&&names.Contains(sums)){best=tag;bestVersion=v;}
        }
        return best;
    }

    static HttpWebRequest Request(string url,int readTimeout) {
        ServicePointManager.SecurityProtocol |= SecurityProtocolType.Tls12;
        var request=(HttpWebRequest)WebRequest.Create(url);
        request.UserAgent="MechFEM-Windows";
        request.Accept="application/vnd.github+json, application/octet-stream, text/plain";
        request.Timeout=8000; request.ReadWriteTimeout=readTimeout;
        request.AutomaticDecompression=DecompressionMethods.GZip|DecompressionMethods.Deflate;
        return request;
    }

    static void CopyBounded(Stream source,Stream target,long max,CancellationToken cancel) {
        var buffer=new byte[65536];long total=0;int n;
        while((n=source.Read(buffer,0,buffer.Length))>0) {
            cancel.ThrowIfCancellationRequested();
            total+=n;if(total>max)throw new InvalidDataException("Release asset is too large");
            target.Write(buffer,0,n);
        }
        cancel.ThrowIfCancellationRequested();
    }

    static string ReadText(string url,int max) {
        using(var response=Request(url,10000).GetResponse())
        using(var src=response.GetResponseStream())
        using(var memory=new MemoryStream()) {
            CopyBounded(src,memory,max,CancellationToken.None);
            return new UTF8Encoding(false,true).GetString(memory.ToArray());
        }
    }

    public static string Check(string root) {
        return LatestWindowsTag(ReadText(api,4*1024*1024),CurrentVersion(root));
    }

    public static string InstallerDigest(string contents) {
        var matches=Regex.Matches(contents??"",@"(?m)^([a-fA-F0-9]{64})[ \t]+\*?MechFEM-Setup\.exe[ \t]*\r?$");
        if(matches.Count!=1)throw new InvalidDataException("Installer checksum is missing or ambiguous");
        return matches[0].Groups[1].Value.ToLowerInvariant();
    }

    static bool DigestMatches(string path,string expected) {
        using(var stream=File.OpenRead(path))
        using(var sha=SHA256.Create()) {
            var actual=BitConverter.ToString(sha.ComputeHash(stream)).Replace("-","").ToLowerInvariant();
            return String.Equals(actual,expected,StringComparison.Ordinal);
        }
    }

    static void CommitVerifiedFile(string part,string destination,bool overwrite,string expected,CancellationToken cancel) {
        if(!DigestMatches(part,expected))throw new InvalidDataException("Installer checksum mismatch");
        cancel.ThrowIfCancellationRequested();
        // The chosen file is changed only after successful verification.
        if(overwrite&&File.Exists(destination))File.Replace(part,destination,null);
        else File.Move(part,destination);
    }

    public static void DownloadVerified(string tag,string destination,bool overwrite,CancellationToken cancel) {
        if(TagVersion(tag)==null)throw new InvalidDataException("Invalid release tag");
        string url=releaseBase+tag+"/";
        string expected=InstallerDigest(ReadText(url+sums,65536));
        string part=destination+".download-"+Guid.NewGuid().ToString("N");
        try {
            cancel.ThrowIfCancellationRequested();
            using(var response=Request(url+installer,30000).GetResponse())
            using(var src=response.GetResponseStream())
            using(var stream=new FileStream(part,FileMode.CreateNew,FileAccess.Write,FileShare.None)) {
                CopyBounded(src,stream,512L*1024*1024,cancel);
            }
            CommitVerifiedFile(part,destination,overwrite,expected,cancel);
        } finally {try {File.Delete(part);}catch{}}
    }

    public static bool SelfTest() {
        const string assets=@"""assets"":[{""name"":""MechFEM-Setup.exe""},{""name"":""SHA256SUMS.txt""}]";
        string rows="[{"+@"""tag_name"":""windows-v0.9.0"",""draft"":false,""prerelease"":false,"+assets+"},{"+
            @"""tag_name"":""windows-v1.2.0"",""draft"":false,""prerelease"":true,"+assets+"},{"+
            @"""tag_name"":""windows-v9.0.0"",""draft"":true,""prerelease"":false,"+assets+"},{"+
            @"""tag_name"":""v9.0.0"",""draft"":false,""prerelease"":false,"+assets+"},{"+
            @"""tag_name"":""windows-v2.0.0"",""draft"":false,""prerelease"":false,""assets"":[]"+ "}]";
        if(LatestWindowsTag(rows,"0.9.0a1")!="windows-v0.9.0"||LatestWindowsTag(rows,"0.9.0")!=null||
            LatestWindowsTag(rows,"1.0.0")!=null||LatestWindowsTag(rows,"0.8.0")!="windows-v0.9.0")return false;
        const string hash="ba7816bf8f01cfea414140de5dae2223b00361a396177a9cb410ff61f20015ad";
        string line=hash+"  MechFEM-Setup.exe\r\n";
        if(InstallerDigest(line)!=hash)return false;
        try {InstallerDigest(line+line);return false;}catch(InvalidDataException){}
        string path=Path.Combine(Path.GetTempPath(),"MechFEM-check-"+Guid.NewGuid().ToString("N"));
        string destination=path+"-destination";
        try {
            File.WriteAllBytes(path,new byte[]{97,98,99});
            File.WriteAllText(destination,"original");
            if(!DigestMatches(path,hash)||DigestMatches(path,new string('0',64)))return false;
            try {CommitVerifiedFile(path,destination,true,new string('0',64),CancellationToken.None);return false;}catch(InvalidDataException){}
            if(File.ReadAllText(destination)!="original")return false;
            using(var cancel=new CancellationTokenSource()){
                cancel.Cancel();
                try {CommitVerifiedFile(path,destination,true,hash,cancel.Token);return false;}catch(OperationCanceledException){}
            }
            if(File.ReadAllText(destination)!="original")return false;
            CommitVerifiedFile(path,destination,true,hash,CancellationToken.None);
            return DigestMatches(destination,hash)&&!File.Exists(path);
        } finally {try{File.Delete(path);File.Delete(destination);}catch{}}
    }
}
