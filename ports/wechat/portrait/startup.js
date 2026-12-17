'use strict';

function launch(wx, loadPlatform, loadManifest, loadScene, timers) {
  const schedule = timers ? timers.setTimeout : setTimeout;
  const cancel = timers ? timers.clearTimeout : clearTimeout;
  let phase = 'START', done = false, painted = false, timer = null, note = '';
  const safe = (fn, arg) => {
    if (typeof fn === 'function') {
      try { fn.call(wx, arg); } catch (_) { /* Some old base libraries do not show every native prompt. */ }
    }
  };
  const display = title => safe(wx.showLoading, {title,mask:false});
  const text = e => String(e && (e.errMsg || e.message || e.reason || e) || '').replace(/[`\r\n]+/g, ' ').slice(0, 135);
  const info = () => {
    try {
      const dev = wx.getDeviceInfo ? wx.getDeviceInfo() : wx.getSystemInfoSync();
      const app = wx.getAppBaseInfo ? wx.getAppBaseInfo() : wx.getSystemInfoSync();
      return [dev.platform, dev.system, app.SDKVersion].filter(Boolean).join(' / ');
    } catch (_) { return ''; }
  };
  function stage(code, title) {
    if (done || painted) return;
    phase = code;
    if (title) display(title);
  }
  function fail(code, error) {
    if (done) return;
    done = true;
    if (timer !== null) cancel(timer);
    safe(wx.hideLoading);
    const detail = text(error) || note;
    const unavailable = code === 'GPU';
    const title = unavailable ? '此环境暂不能渲染 3D' : '雪松镇启动未完成';
    const reason = unavailable ? '微信小游戏未提供 WebGL2。需要检查 iOS 高性能模式和机型支持。' :
      '请截图提供下面的诊断信息。未切换成低画质场景。';
    safe(wx.showModal, {title,content:[reason,'阶段：' + code,detail,info()].filter(Boolean).join('\n'),showCancel:false});
    console.error('[JJ startup]', code, detail);
  }
  function firstFrame() {
    if (done || painted) return;
    painted = true;
    if (timer !== null) cancel(timer);
    safe(wx.hideLoading);
  }
  const diagnostic = {
    stage,
    firstFrame,
    note(code, err) {
      if (!done && !painted) {
        phase = code;
        note = text(err);
      }
    },
  };
  function runtimeError(err) {
    if (!painted) fail(phase,err);
    else console.error('[JJ runtime]',text(err));
  }
  // Use native UI independently of the first WebGL frame: shader startup can
  // fail before drawing anything, including the in-world HUD.
  display('正在启动雪松镇');
  safe(wx.onError, runtimeError);
  safe(wx.onUnhandledRejection, event => runtimeError(event && event.reason));
  timer = schedule(() => {
    if(!painted) fail(phase, note || '超过 25 秒未出现 3D 画面');
  }, 25000);
  // Let the native loading surface paint before parsing the renderer bundle.
  schedule(() => {
    if (done) return;
    try {
      stage('GPU', '正在检测 3D');
      const host = loadPlatform()(wx,loadManifest(),diagnostic);
      stage('SCENE', '正在载入雪松镇');
      loadScene().start(wx,host);
    } catch (error) {
      fail(error && error.code === 'JJ_NO_WEBGL2' ? 'GPU' : phase, error);
    }
  }, 25);
  return diagnostic;
}
module.exports = launch;
