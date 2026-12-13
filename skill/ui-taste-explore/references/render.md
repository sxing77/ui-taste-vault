# 重跑与换项目

以下命令从 ui-taste-vault 仓库根目录运行，使用 Node 24 和本机 Chrome 或 Edge。脚本引用仓库的 tools/browser.mjs。只渲染可信的本地静态草稿。输出到新目录，重跑时换目录名。

## 重现小葫芦

```powershell
node examples/hulu-round2/source/build.cjs ./hulu-html
node skill/ui-taste-explore/scripts/render.mjs ./hulu-html ./hulu-png 1160 788 1.5
```

内容与布局来自 build.cjs，样式来自 desktop.css，icons.json 固定本轮使用的 Lucide 图标和项目标识。图片分别来自 examples/hulu-round2/hangzhou.png 和 examples/hulu-five/lake.png。静态输出不连接实际微信或记忆库。窗口 1060 × 700，截图含周围桌面。各平台字体与浏览器可能改变渲染结果。

## 新任务

为每个待比较状态生成一个独立 HTML，文件名形如 01-1.html、02-1.html，素材用相对路径。按当前产品实际尺寸执行第二条命令，替换输入目录、输出目录、视口宽高和像素比。截图器只读取输入目录第一层的 HTML。无需读取小葫芦的代码或安装前端包。

HTML 中可用 data-fit 标记预期不可滚动的容器。report.json 记录横向溢出、main 与标记容器纵向溢出、损坏的 img 和空白页。检测有异常时保留图片并以非零状态退出。长页面只截取首屏。对可滚动内容按需要另设状态。脚本不验证审美、文字含义、业务功能和交互。
