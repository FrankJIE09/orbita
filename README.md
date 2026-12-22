# 星轨 · Orbita

交互式日地月三维模拟器。

- 演示比例与真实比例，支持太阳、地球、月球、地月系统近景和全景。
- 旋转、缩放、平移、时间加速及日期跳转。
- 地轴倾斜、自转、公转、月相、昼夜、大气层和轨道。

## 访问

打开根目录的 `index.html`，无需网络、服务器或第三方依赖。GitHub Pages 从 main 分支根目录发布同一个文件。

## 本地开发

源代码文件为 `astro.js`（天文计算）、`paint.js`（渲染）、`app.js` 与 `controls.js`（交互）、`style.css` 和 `index.tpl`。贴图位于 `dist/assets`。

使用 Node.js 重新生成单文件网页：

```sh
node build.cjs index.html
```

## 模型

使用开普勒轨道与月球主要摄动项的近似模型，详见 [Paul Schlyter](https://stjarnhimlen.se/comp/ppcomp.html)。半径和距离取千米单位。演示模式放大天体和月球轨道。模拟仅供可视化学习，不作为高精度历表或日月食预报工具。

太阳、云层、月面、星空的纹理由程序生成。地球表面使用基于真实地理分布的全球底图，灯光仅作视觉演示。
