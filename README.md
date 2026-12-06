![](zelda-botw/cover.png)
# Botw-Savediter
塞尔达传说：旷野之息 游戏存档修改器

需求、改动与验收记录见 [docs 文档目录](docs/README.md)，后续每次调整在变更日志末尾追加。

### 桌面版（Tauri v2）

`desktop/` 是 Tauri v2 原生外壳，复用 `zelda-botw/` 的同一份界面代码，网页版仍然可用。桌面版通过系统对话框打开存档，保存时直接覆盖原文件，并在首次覆盖前生成同名 `.bak` 备份。支持 Windows x64、macOS arm64/x64、Linux x64；Android/iOS 随后接入。

需要 Rust 工具链与 Tauri 前置依赖。首次运行：

```sh
npm --prefix desktop install
npm --prefix desktop run dev
```

打包当前平台安装包：

```sh
npm --prefix desktop run build
```

构建说明与验收步骤见 [docs/TESTING.md](docs/TESTING.md)。

----

### 当前进行中

- UI界面的改造 [设计文件 - Figma](https://www.figma.com/file/soYx0CKkQkFEdFc3pUdC6I/Botw-Savediter?node-id=2%3A18&t=neAXrD9xBkXkUOsr-1)

### 项目进度 90%

UI 界面：
- 起始页面 100% 中文的logo 和 文字
- 修改器内页 100%


----

物品词条：
- 武器 100%
- 盾 100%
- 衣服 100%
- 弓箭 100%
- 材料 100%
- 料理 100%
- 重要物品 40/42 （ 马匹 原作者还有很多词条没有添加 还需要增加词条 ）

### 难题

- 料理的中文名称（ 不能简单的中文翻译，需要和游戏内保持一致。）
- 高级编辑 中使用的是 CSV 数据库，这个不知道如何修改。但是这个操作普通玩家应该用不到吧。高级玩家应该无压力，所以就这样吧，这部分不翻译了。哈哈。

### 求助

如果你愿意一起帮忙，可以在 https://github.com/kailous/Botw-Savediter/tree/main/assist 找到还没翻译完成的词条库。
当前还有一个: 

- other.js 这个是重要物品的词条库

翻译遵循和中文版游戏内保持一直的原则，所以不需要机器翻译，或者个人翻译。

### 关于 savediter.sh 这个脚本

这个是一个修改存档的辅助脚本，配置好后，可以自动创建存档备份，打开存档目录&修改页面。
提供了清理配置文件和存档备份的功能。这个脚本要求你保持 mlc01 文件夹在默认位置。

### 鸣谢
- 修改器的原项目：https://github.com/marcrobledo/savegame-editors/tree/master/zelda-botw
  在线的修改器，所以能跨平台，这大概是 MacOS 上能找到的最好的修改器了。
- Botw 的 Wiki：https://zelda.huijiwiki.com/
  中文世界中，大概这是最规范的《塞尔达传说：旷野之息》Wiki了，中英日多语言支持，给翻译工作提供了非常多的便利。

----

### 本地版本
![Botw-Savediter](http://kailous.github.io/Botw-Savediter-Local/bin/cover.png)   
### Botw-Savediter-Local
塞尔达传说：旷野之息 游戏存档修改器的本地单文件版本 <br/>
本来想打包 App 的，但是发现再怎么压缩文件都很大，不如就单个页面文件吧。没有把 [css] 和 [js] 等等 都放到本地是因为后期更新不太方便。这样一个单html文件直接放在 [mlc1] 根目录去，使用起来也比较简单。

----

*tips：这个本地版的，主要是为了解决一个痛点，就是存档编号的问题，以往需要对照着图片确认是哪个存档。但现在这个但文件版本可以获取到存档的截图直接列出来，并标注上编号。方便确认那个是你需要修改的。*

[Botw-Savediter-Local Github](https://github.com/kailous/Botw-Savediter-Local/)


地图页先选择“林克位置”“传送标注器”“马匹位置”“地图标记”或“开启地点”，再直接点击地图操作。地图页在宽屏下会自动加宽，其他页面保持同一宽度。马匹页可添加马匹（最多 5 匹）；每匹马旁的“地图定位”会把它设为当前马并切换到地图马匹工具，点击地图即可移动马匹位置。普通地点默认估算地面高度，也可关闭自动高度后手动调整；建筑、水面和洞穴的位置可能需要调整高度。鼠标滚轮可缩放，按住地图拖动可平移；触屏支持单指拖动和双指缩放，“适应”可恢复全图。

足迹画笔需要选择存档目录 `tracker` 中的 `trackblock*.sav` 文件。存档里的“记录块”就是文件的 Track ID（文件头第 2 个字节），文件名编号是 Track ID 除以 32 的余数；普通模式使用 `trackblockNN.sav`，大师模式使用 `trackblock_hardNN.sav`，多个存档可以共用同一文件的不同记录段。选择文件后地图会显示已有轨迹和当前记录段；可绘制后导出，也可用“清空所选段 / 清空全部足迹”导出不含轨迹的副本。把导出文件改回原文件名、先备份原文件，再完全退出游戏后放回 `tracker` 目录。导出内容会替换所选记录段，其他记录段保持不变。
