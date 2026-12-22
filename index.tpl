<!doctype html>
<html lang="zh-CN">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width,initial-scale=1,maximum-scale=1,viewport-fit=cover">
<meta name="theme-color" content="#060b15">
<title>星轨 · 日地月系统</title>
<style>/*STYLE*/</style>
</head>
<body>
<main id="app">
<canvas id="universe" tabindex="0" aria-label="日地月三维视图。拖动旋转，滚轮缩放，点击天体聚焦，按空格暂停或播放。"></canvas>
<div id="loading"><i></i>正在绘制星空</div>
<div class="tint"></div>
<div id="labels"></div>
<header>
 <div class="brand">
  <svg viewBox="0 0 44 44" width="44" height="44" fill="none" aria-hidden="true"><circle cx="22" cy="22" r="12" stroke="currentColor" stroke-width="2.2"/><path d="M9.7 21.3C3 27.8.9 33.1 3.1 35.1c3.1 3 14.2-1 24.2-8.6C37.7 18.7 43 10.9 40.5 8.2c-1.7-1.9-6.7-.8-12.2 1.8" stroke="#90d6ff" stroke-width="2.15" stroke-linecap="round"/><circle cx="34.4" cy="20.7" r="3.15" fill="#9ae0ff"/><circle cx="22" cy="22" r="2.5" fill="white"/></svg>
  <h1>星轨</h1><b></b><span>日地月系统</span>
 </div>
 <div class="actions">
  <div id="scale" class="surface segment" aria-label="比例选择"><button id="demo" aria-pressed="true">演示比例</button><button id="true" aria-pressed="false">真实比例</button></div>
  <div class="wrap">
   <button class="iconButton surface" id="layers" data-icon="layers" aria-label="显示设置" title="显示设置" aria-expanded="false" aria-controls="settings"></button>
   <div class="popup" id="settings" hidden>
    <h2>显示设置</h2>
    <label><span>公转轨道</span><input type="checkbox" id="orbits" checked></label>
    <label><span>天体名称</span><input type="checkbox" id="names" checked></label>
    <label><span>地球云层</span><input type="checkbox" id="clouds" checked></label>
    <label><span>观测数据</span><input type="checkbox" id="data" checked></label>
    <button id="info" data-icon="info">操作与模拟说明</button>
   </div>
  </div>
  <button id="full" class="iconButton surface" data-icon="expand" title="全屏" aria-label="全屏"></button>
 </div>
</header>
<div class="viewtools">
 <div class="surface zoom"><button id="plus" data-icon="plus" aria-label="放大" title="放大 (+)"></button><i></i><button id="minus" data-icon="minus" aria-label="缩小" title="缩小 (−)"></button></div>
 <button id="home" class="iconButton surface" data-icon="center" title="重置视角 (R)" aria-label="重置视角"></button>
</div>
<div id="message" role="status" hidden></div>
<div class="deck">
 <section id="readouts" aria-label="观测数据">
  <div class="metric"><span class="key"><i class="sunline"></i>日地距离</span><strong id="distSun"></strong></div>
  <i class="divide"></i>
  <div class="metric"><span class="key"><i class="moonline"></i>地月距离</span><strong id="distMoon"></strong></div>
  <i class="divide"></i>
  <div class="metric"><span class="key"><canvas width="42" height="42" id="phaseIcon"></canvas>月相</span><strong id="phase"></strong></div>
 </section>
 <aside class="tips"><span data-icon="drag">拖动旋转</span><span data-icon="wheel">滚轮缩放</span></aside>
 <div id="console" class="surface">
  <div class="controlRow">
   <div class="datetime">
    <div class="wrap">
     <button id="dateToggle" aria-label="选择模拟日期和时间" aria-expanded="false" aria-controls="dateBox" title="选择北京时间"><i data-icon="calendar"></i><span id="stamp"></span><i data-icon="down"></i></button>
     <form id="dateBox" class="popup" hidden>
      <h2>模拟时间 <small>北京时间</small></h2>
      <input id="inputDate" aria-label="日期和时间" type="datetime-local" min="1900-01-01T00:00" max="2099-12-31T23:59" required>
      <div class="buttons"><button type="button" id="opening">初始时间</button><button type="submit" class="confirm">确定</button></div>
     </form>
    </div>
    <button id="now" title="同步至当前时间，以实际速度播放">现在</button>
   </div>
   <div class="playback">
    <button id="prev" class="step" data-icon="prev" aria-label="后退一天" title="后退一天 (←)"></button>
    <button id="play" data-icon="pause" aria-label="暂停" title="暂停 (空格)"></button>
    <button id="next" class="step" data-icon="next" aria-label="前进一天" title="前进一天 (→)"></button>
    <i class="divide"></i>
    <div class="wrap">
     <button id="rate" aria-expanded="false" aria-controls="rates" title="时间流速"><span id="rateText"></span><i data-icon="down"></i></button>
     <div id="rates" class="popup" hidden><h2>时间流速</h2><div id="rateOptions"></div><label>倒放<input type="checkbox" id="reverse"></label></div>
    </div>
   </div>
   <div id="views" class="segment" aria-label="观测视角">
    <button data-focus="-1" aria-pressed="true" data-icon="orbit">全景</button>
    <button data-focus="0" aria-pressed="false"><i class="mini sun"></i>太阳</button>
    <button data-focus="1" aria-pressed="false"><i class="mini earth"></i>地球</button>
    <button data-focus="2" aria-pressed="false"><i class="mini moon"></i>月球</button>
    <button data-focus="3" aria-pressed="false" hidden>地月</button>
   </div>
  </div>
  <div id="scrub" role="slider" tabindex="0" aria-label="拖动时间轴调整日期，方向键按小时调整" aria-valuemin="1900" aria-valuemax="2100"><canvas id="ruler"></canvas><i></i></div>
 </div>
</div>
<dialog id="about" aria-labelledby="aboutTitle">
 <div class="dialogTitle"><h2 id="aboutTitle">操作与模拟说明</h2><button aria-label="关闭" data-icon="close" id="close"></button></div>
 <h3>探索视角</h3>
 <p>拖动旋转视角，滚轮或双指捏合缩放。按住 Shift 拖动或双指移动可平移画面。点击天体进入近景，选择「全景」返回。按 R 重置相机。</p>
 <h3>时间与月相</h3>
 <p>拖动时间轴或点击日期跳转。空格控制播放，左右方向键切换前后一天。「现在」同步北京时间并恢复实时速度。月相表示从地球看到的月球受光比例，画面中的月面取决于观察方向。</p>
 <h3>比例与精度</h3>
 <p>演示比例会分别放大天体和月球轨道。真实比例使用统一的千米尺度，太阳、地球和月球的半径分别取 695,700、6,371 和 1,737.4 千米。此时选「地月」可同时观察地球和月球，定位标记不代表直径。</p>
 <p>三维场景使用正交投影。公转位置按开普勒轨道和月球主要摄动项近似计算，考虑了地轴倾斜与月球同步自转。昼夜、云层、灯光、月面地形和日冕用于可视化演示，不能用于精密测量或食象预报。</p>
 <div class="sources">数据与方法　<a href="https://science.nasa.gov/earth/earth-observatory/blue-marble-next-generation/" target="_blank" rel="noreferrer">NASA Blue Marble</a>　<a href="https://stjarnhimlen.se/comp/ppcomp.html" target="_blank" rel="noreferrer">Paul Schlyter 轨道算法</a></div>
</dialog>
</main>
<script>
/*APP*/
</script>
</body>
</html>
