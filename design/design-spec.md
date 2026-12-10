# iCondo — 设施预约成功页（设计交接说明）

根据两张原始截图（`455 × 1024 px`，比例 `1 : 2.25`）1:1 还原为**全矢量、分层命名、文字可直接编辑**的设计文件，画板标准尺寸为 **`360 × 810 dp`**（与原图长宽比完全一致，所有间距、圆角、字号均为整洁设计值）。

---

## 文件清单

| 文件 | 用途 |
| :--- | :--- |
| `booking-successful-master.svg` | **推荐直接发给设计师**：总览画板，包含 `gym` 与 `tennis` 两个完整页面 + 右侧色板、字体规范、图标组件与关键尺寸 |
| `booking-successful-gym.svg` | 独立单页可编辑矢量稿（`360 × 810`）：Gym 预约成功页 |
| `booking-successful-tennis.svg` | 独立单页可编辑矢量稿（`360 × 810`）：Tennis 预约成功页 |
| `booking-successful-master.pdf` | 矢量 PDF 版本（适合用 Adobe Illustrator / Affinity Designer / 预览直接打开） |
| `preview.png` | `2×` 高清总览预览图（`2480 × 1912 px`），方便微信/邮件快速沟通 |
| `icons/icon-back-arrow.svg` | 独立矢量图标：返回箭头（`24 × 24`） |
| `icons/icon-calendar.svg` | 独立矢量图标：青色日历，透明镂空路径（`48 × 48`） |
| `icons/icon-calendar-white.svg` | 独立矢量图标：白色日历，用于底部按钮（`32 × 32`） |
| `icons/icon-facility-gym.svg` | 独立矢量图标：健身房哑铃（`48 × 48`） |
| `icons/icon-facility-tennis.svg` | 独立矢量图标：网球拍与网球（`48 × 48`） |

---

## 导入方式

- **Figma / 即时设计 / MasterGo / Penpot**：直接将 `booking-successful-master.svg`（或单页 `.svg`）拖入画布即可。所有 `<g>` 分组会保留为清晰的图层结构，文字与矢量图标均可直接修改；建议导入后按需将页面转为 Frame 并开启 Auto Layout。
- **Sketch**：直接拖入 `.svg` 文件，图层与矢量路径完整保留。
- **Adobe Illustrator / Affinity Designer**：可直接打开 `.svg` 或 `booking-successful-master.pdf`。
- **关于尺寸换算**：当前画板为 `360 × 810 dp`。如需切换为其他常见画板宽度，可整体等比缩放或按比例调整（`375 px`：`×1.042`；`390 px`：`×1.083`；`412 px`：`×1.144`）。

---

## 色彩规范（Color Tokens）

| 名称 | Hex | RGB | 用途 |
| :--- | :--- | :--- | :--- |
| Primary Teal | `#5BC6CC` | `91, 198, 204` | 主按钮背景、图标、分区标题、虚线边框、返回箭头 |
| Banner Tint | `#DFF4F7` | `223, 244, 247` | 成功提示卡片底色（约为主色 20% 浅色叠加白底） |
| Primary Text | `#262626` | `38, 38, 38` | 顶部标题、提示文案、日期时间、设施名称与场地 |
| Surface White | `#FFFFFF` | `255, 255, 255` | 页面背景、主按钮文字与图标 |
| Gesture Pill | `#686868` | `104, 104, 104` | 底部系统手势条 |
| Status Bar Ink | `#000000` | `0, 0, 0` | 顶部状态栏时间与图标（电池底槽 `#CCCCCC`） |

---

## 字体规范（Typography）

- **主字体**：`Montserrat`（Google Fonts 免费字体，Figma / MasterGo / 即时设计均已内置）。
  > 说明：SVG 中已设置回退字体 `Montserrat, 'Avenir Next', 'Helvetica Neue', Arial, sans-serif`。在 Figma 等内置 `Montserrat` 的工具中打开会自动匹配原图字宽与字形；若在未安装 `Montserrat` 的本地设备直接预览（含本次导出的 `preview.png` / `.pdf`），会回退为 `Avenir Next`，字宽略窄属正常现象。
- **状态栏字体**：`Roboto`（回退 `SF Pro Text`）。

| 元素 | 字号 | 字重 | 颜色 | 对齐 |
| :--- | :--- | :--- | :--- | :--- |
| Header Title（`gym` / `tennis`） | `20 px` | Medium (`500`) | `#262626` | 右对齐 |
| Banner 文案（`BOOKING SUCCESSFUL` / `Have Fun!`） | `20 px` | SemiBold (`600`) | `#262626` | 居中（行距 `25 px`） |
| Section Label（`BOOKING` / `FACILITY`） | `16 px` | SemiBold (`600`) | `#5BC6CC` | 左对齐（字距 `0.2 px`） |
| 内容正文（日期/时间/设施/场地） | `16 px` | Medium (`500`) | `#262626` | 左对齐（行距 `26 px`） |
| 底部按钮（`add to calendar`） | `19 px` | SemiBold (`600`) | `#FFFFFF` | 图标+文字整体居中 |
| 状态栏时间（`8:44`） | `14.5 px` | Medium (`500`) | `#000000` | 左对齐 |

---

## 关键尺寸与图层结构

### 关键尺寸（基于 `360 × 810`）
- **内容左右边距**：`28 px`（内容宽度 `304 px`）
- **顶部状态栏**：高度 `52 px`（已去除原截图中的个人 App 通知图标，保留时间、信号、Wi-Fi、电池，独立成组可一键隐藏）
- **顶部导航栏（Header）**：`y = 52..120`（高 `68 px`）；返回箭头距左 `16.5 px`（线宽 `2.2 px`），标题距右 `19 px`
- **成功提示卡片（Success Banner）**：
  - 外层虚线框：`304 × 82 px`，圆角 `6 px`，描边 `2 px`（`stroke-dasharray="3.1 6.1"`，圆头端点）
  - 内层浅蓝卡：`286 × 64 px`，圆角 `4 px`，距外框内缩 `9 px`
- **信息区块**：图标列居中于 `x = 50.6 px`（`48 × 48` 图标槽），文字起始 `x = 102 px`
- **底部主按钮（Bottom CTA Button）**：`360 × 60 px`（`y = 718..778`），仅顶部左右圆角 `10 px`
- **底部手势导航栏（Navigation Bar）**：`360 × 32 px`，手势条 `95 × 3.5 px`（圆角 `1.75 px`）

### 图层层级
```text
Screen Background
Status Bar          (可一键隐藏/替换系统状态栏)
Header              (Icon / Back Arrow, Header Title)
Success Banner      (Banner Dashed Border, Banner Inner Card, Banner Heading, Banner Subheading)
Booking Section     (Section Label / BOOKING, Icon / Calendar, Booking Details)
Facility Section    (Section Label / FACILITY, Icon / Facility ..., Facility Details)
Bottom CTA Button   (Button Background, Button Content)
Navigation Bar      (可一键隐藏/替换底部手势条)
```

---

## 两个页面间的动态变量字段

两个页面共用完全相同的版式模板，仅以下 6 处为动态数据：

| 字段图层 | 页面 01（Gym） | 页面 02（Tennis） |
| :--- | :--- | :--- |
| `Header Title` | `gym` | `tennis` |
| `Booking Date` | `Thu, 10 Dec 2026` | `Fri, 11 Dec 2026` |
| `Booking Time` | `07:00 PM - 08:00 PM` | `06:00 PM - 07:00 PM` |
| `Icon / Facility ...` | 哑铃图标（`icon-facility-gym.svg`） | 网球拍图标（`icon-facility-tennis.svg`） |
| `Facility Name` | `gym` | `tennis` |
| `Facility Slot` | `slot 1` | `court 1` |
