using System;
using System.Diagnostics;
using System.IO;
using System.IO.Compression;
using System.Reflection;
using System.Security.Cryptography;
using System.Windows.Forms;
class Launcher {
 [STAThread] static int Main(string[] args) {
  try {
   string root = Path.Combine(Environment.GetFolderPath(Environment.SpecialFolder.LocalApplicationData),"Mendstrike","runtime");
   Directory.CreateDirectory(root);
   using(var stream=Assembly.GetExecutingAssembly().GetManifestResourceStream("bundle.zip")){
    string hash;
    using(var sha=SHA256.Create())hash=BitConverter.ToString(sha.ComputeHash(stream)).Replace("-","");
    string target=Path.Combine(root,hash);stream.Position=0;
    if(!Directory.Exists(target)){
     string stage=Path.Combine(root,Guid.NewGuid().ToString("N"));Directory.CreateDirectory(stage);
     using(var archive=new ZipArchive(stream,ZipArchiveMode.Read,true))archive.ExtractToDirectory(stage);
     try{Directory.Move(stage,target);}catch(IOException){if(!Directory.Exists(target))throw;}
    }
    bool test=args.Length==2&&args[0]=="--self-test";
    using(var process=Process.Start(new ProcessStartInfo(Path.Combine(target,"Companion.exe"),test?"--self-test \""+Path.GetFullPath(args[1])+"\"":""){UseShellExecute=false,WorkingDirectory=target})){
     if(test){if(!process.WaitForExit(90000)){process.Kill();return 2;}return process.ExitCode;}
    }
   }
   return 0;
  }catch(Exception e){if(args.Length==0)MessageBox.Show(e.Message,"Mendstrike");return 1;}
 }
}
