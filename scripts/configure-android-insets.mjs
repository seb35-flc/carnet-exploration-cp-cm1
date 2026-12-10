import fs from "node:fs";
import path from "node:path";
const root = path.resolve("android/app/src/main/java");
function locate(dir) {
  for (const e of fs.readdirSync(dir, {withFileTypes:true})) {
    const p=path.join(dir,e.name);
    if(e.isDirectory()){const hit=locate(p);if(hit)return hit;}
    else if(e.name==="MainActivity.java") return p;
  }
  return null;
}
if(!fs.existsSync(root)) throw new Error("Run npx cap add android first.");
const file=locate(root);
if(!file) throw new Error("MainActivity.java not found.");
const pkg=path.relative(root,path.dirname(file)).split(path.sep).join(".");
const source=`package ${pkg};

import android.graphics.Color;
import android.os.Build;
import android.os.Bundle;
import android.view.View;
import android.view.Window;
import com.getcapacitor.BridgeActivity;
import androidx.core.view.WindowCompat;

public class MainActivity extends BridgeActivity {
  @Override
  public void onCreate(Bundle savedInstanceState) {
    super.onCreate(savedInstanceState);
    Window window=getWindow();
    window.setStatusBarColor(Color.TRANSPARENT);
    window.setNavigationBarColor(Color.TRANSPARENT);
    if(Build.VERSION.SDK_INT >= 35) {
      WindowCompat.setDecorFitsSystemWindows(window, false);
      final View content=findViewById(android.R.id.content);
      final int l=content.getPaddingLeft(), t=content.getPaddingTop();
      final int r=content.getPaddingRight(), b=content.getPaddingBottom();
      content.setOnApplyWindowInsetsListener((view,insets)->{
        view.setPadding(l+insets.getSystemWindowInsetLeft(),
          t+insets.getSystemWindowInsetTop(),
          r+insets.getSystemWindowInsetRight(),
          b+insets.getSystemWindowInsetBottom());
        return insets.consumeSystemWindowInsets();
      });
      content.requestApplyInsets();
    }
  }
}
`;
fs.writeFileSync(file,source,"utf8");
console.log("Applied Android system-bar insets: "+file);
