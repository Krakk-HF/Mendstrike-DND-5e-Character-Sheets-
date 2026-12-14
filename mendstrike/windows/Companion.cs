using System;
using System.Drawing;
using System.Net;
using System.Text;
using System.Text.RegularExpressions;
using System.Collections.Generic;
using System.IO;
using System.Threading;
using System.Windows.Forms;
using Microsoft.Web.WebView2.Core;
using Microsoft.Web.WebView2.WinForms;
using System.Web.Script.Serialization;
class Companion {
 [STAThread] static int Main(string[] args){
  bool test=args.Length==2&&args[0]=="--self-test";
  string data=Path.Combine(Environment.GetFolderPath(Environment.SpecialFolder.LocalApplicationData),"Mendstrike");
  string profile=test?Path.Combine(Path.GetTempPath(),"MendstrikeQA-"+Guid.NewGuid().ToString("N")):Path.Combine(data,"DesktopProfile");
  int result=1;
  bool first;using(var mutex=new Mutex(true,test?Guid.NewGuid().ToString():@"Local\MendstrikeDesktop16",out first)){
   if(!first)return 0;
   Application.EnableVisualStyles();
   using(var form=new Form{Text="Mendstrike | D&D Companion",Size=new Size(1080,860),StartPosition=FormStartPosition.CenterScreen})
   using(var view=new WebView2{Dock=DockStyle.Fill}){
    form.Controls.Add(view);
    form.Shown+=async(sender,e)=>{
     try{
      var env=await CoreWebView2Environment.CreateAsync(null,profile);
      await view.EnsureCoreWebView2Async(env);
      var core=view.CoreWebView2;
      string assets=Path.Combine(AppDomain.CurrentDomain.BaseDirectory,"docs");
      core.SetVirtualHostNameToFolderMapping("mendstrike.local",assets,CoreWebView2HostResourceAccessKind.DenyCors);
      var json=new JavaScriptSerializer{MaxJsonLength=32000000};
      string previous=Path.Combine(data,"character.json");
      string initial=test||!File.Exists(previous)?File.ReadAllText(Path.Combine(assets,"desktop-seed.json")):File.ReadAllText(previous);
      object parsed=json.DeserializeObject(initial);
      await core.AddScriptToExecuteOnDocumentCreatedAsync("if(location.origin==='https://mendstrike.local'&&window===top){window.desktopSheet="+json.Serialize(parsed)+";window.desktopDefaultArt=window.desktopSheet.name.startsWith('Krakk');}");
      core.NavigationStarting+=(obj,nav)=>{Uri uri;if(!Uri.TryCreate(nav.Uri,UriKind.Absolute,out uri)||uri.Host!="mendstrike.local")nav.Cancel=true;};
      core.NewWindowRequested+=(obj,nav)=>nav.Handled=true;
      Uri discord=null;
      core.WebMessageReceived+=async(obj,msg)=>{
       if(msg.Source!="https://mendstrike.local/index.html")return;
       var dataMsg=json.DeserializeObject(msg.WebMessageAsJson) as Dictionary<string,object>;
       if(dataMsg==null||!dataMsg.ContainsKey("type"))return;
       string kind=dataMsg["type"] as string;
       try{
        if(kind=="connect-discord"){
         using(var dialog=new Form{Text="Discord channel webhook",Width=500,Height=150,StartPosition=FormStartPosition.CenterParent}){
          var input=new TextBox{Dock=DockStyle.Top,UseSystemPasswordChar=true};
          var ok=new Button{Text="Connect for this session",Dock=DockStyle.Bottom,DialogResult=DialogResult.OK};
          dialog.Controls.Add(input);dialog.Controls.Add(new Label{Text="Paste the webhook URL from your Discord channel settings.",Dock=DockStyle.Top});dialog.Controls.Add(ok);dialog.AcceptButton=ok;
          if(dialog.ShowDialog(form)!=DialogResult.OK)return;
          Uri target;if(!Uri.TryCreate(input.Text.Trim(),UriKind.Absolute,out target)||target.Scheme!="https"||!target.IsDefaultPort||target.Host!="discord.com"||!String.IsNullOrEmpty(target.UserInfo)||!Regex.IsMatch(target.AbsolutePath,@"^/api/webhooks/[0-9]+/[A-Za-z0-9_-]+$"))throw new Exception("Enter a Discord channel webhook URL.");
          discord=target;form.Text="Mendstrike | Discord connected";
         }
        }else if(kind=="disconnect-discord"){discord=null;form.Text="Mendstrike | D&D Companion";}
        else if(kind=="public-roll"&&discord!=null&&dataMsg.ContainsKey("roll")){
         string content=dataMsg["roll"] as string;if(String.IsNullOrWhiteSpace(content)||content.Length>500)return;
         using(var client=new WebClient()){
          client.Headers[HttpRequestHeader.ContentType]="application/json";
          byte[] payload=Encoding.UTF8.GetBytes(json.Serialize(new {content=content,allowed_mentions=new {parse=new string[0]}}));
          try{await client.UploadDataTaskAsync(discord,"POST",payload);}catch(WebException){throw new Exception("Discord could not receive this roll. Check your connection or reconnect the channel.");}
         }
        }
       }catch(Exception err){MessageBox.Show(form,err.Message,"Mendstrike Discord");}
      };
      if(test){
       core.WebMessageReceived+=(obj,msg)=>{string report=msg.TryGetWebMessageAsString();File.WriteAllText(args[1],report);result=report.StartsWith("PASS")?0:1;form.Close();};
       await core.AddScriptToExecuteOnDocumentCreatedAsync(File.ReadAllText(Path.Combine(AppDomain.CurrentDomain.BaseDirectory,"smoke.js")));
      }
      core.Navigate("https://mendstrike.local/index.html");if(!test)result=0;
     }catch(Exception ex){if(test)File.WriteAllText(args[1],ex.ToString());else MessageBox.Show(ex.Message,"Mendstrike startup");form.Close();}
    };
    Application.Run(form);
   }
  }return result;
 }
}
