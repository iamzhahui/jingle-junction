(() => {
  if (window.__M0_TICKET_BOOTED__) return;
  window.__M0_TICKET_BOOTED__ = true;

  const STAGES = [
    { key: 'all', label: '全部' },
    { key: 'unclaimed', label: '待认领' },
    { key: 'repairing', label: '正在修复' },
    { key: 'planned', label: '未来计划' },
    { key: 'closed', label: '已关闭' },
  ];
  const STAGE_LABEL = {
    unclaimed: '待认领',
    repairing: '正在修复',
    planned: '未来计划',
    closed: '已关闭',
  };
  const CATEGORIES = [
    { value: 'suggestion', label: '体验建议' },
    { value: 'bug', label: '缺陷' },
    { value: 'question', label: '疑问确认' },
    { value: 'feature', label: '新功能' },
    { value: 'plan', label: '未来计划' },
    { value: 'other', label: '其他' },
  ];
  const MODULES = [
  {
    "value": "overview",
    "label": "总览"
  },
  {
    "value": "n1",
    "label": "角色与动作"
  },
  {
    "value": "n5",
    "label": "建筑与摊位"
  },
  {
    "value": "n4",
    "label": "游乐设施"
  },
  {
    "value": "n6",
    "label": "光影与场景"
  },
  {
    "value": "n8",
    "label": "聊天与互动"
  },
  {
    "value": "other",
    "label": "其他"
  }
];
  const URGENCIES = [
    { value: 'normal', label: '普通' },
    { value: 'urgent', label: '紧急' },
  ];
  const IMPORTANCES = [
    { value: 'normal', label: '普通' },
    { value: 'important', label: '重要' },
  ];
  const QUICK_EMOJIS = ['👍', '👌', '🙏', '🎉', '🫡', '❤️'];
  const EMOJI_GROUPS = [
    {
      id: 'faces',
      label: '情绪',
      emojis: [
        ['😀','开心'],['😄','大笑'],['😁','呲牙'],['😆','笑眯眯'],['😅','汗颜'],['😂','笑哭'],['🤣','笑翻'],['😊','微笑'],
        ['😇','乖巧'],['🙂','微微笑'],['😉','眨眼'],['😌','舒心'],['😍','爱慕'],['🥰','喜欢'],['😘','飞吻'],['😋','美味'],
        ['😜','调皮'],['🤪','搞怪'],['🤨','挑眉'],['🧐','端详'],['🤓','认真'],['😎','酷'],['🤩','崇拜'],['🥳','派对'],
        ['😏','得意'],['😒','无语'],['😔','失落'],['😟','担忧'],['😕','困惑'],['🙁','难过'],['🥺','委屈'],['😢','流泪'],
        ['😭','大哭'],['😤','傲娇'],['😠','生气'],['🤯','脑洞大开'],['😳','脸红'],['🥵','抓狂'],['🥶','冷汗'],['😱','震惊'],
        ['😮','惊讶'],['😯','诧异'],['🤔','思考'],['🫡','收到'],['🤫','嘘'],['🫠','融化'],['🥲','含泪微笑'],['😴','困了'],
      ],
    },
    {
      id: 'gestures',
      label: '手势',
      emojis: [
        ['👍','赞'],['👎','踩'],['👌','好的'],['✌️','胜利'],['🤞','祈愿'],['🫶','比心'],['👏','鼓掌'],['🙌','太棒了'],
        ['🤝','握手'],['🙏','感谢'],['💪','加油'],['👋','挥手'],['✋','举手'],['👊','碰拳'],['🤙','随时联系'],['👆','看上面'],
        ['👇','看下面'],['👈','看左边'],['👉','看右边'],['✍️','记录中'],['👀','关注'],['🙇','致歉'],['🤦','捂脸'],['🤷','摊手'],
      ],
    },
    {
      id: 'work',
      label: '状态',
      emojis: [
        ['✅','完成'],['☑️','已勾选'],['❌','不通过'],['⚠️','注意'],['🚫','禁止'],['❓','疑问'],['❗','感叹号'],['💬','讨论'],
        ['📌','置顶'],['📍','定位'],['🎯','命中目标'],['🚀','起飞'],['💡','灵感'],['🔥','火热'],['💯','满分'],['⚡','高效'],
        ['🛠️','修复中'],['🔧','调整'],['🐛','缺陷'],['🧪','测试'],['🔍','排查'],['📦','打包'],['📝','文档'],['📊','数据'],
        ['📈','增长'],['🔒','安全'],['⏳','等待中'],['⏰','闹钟'],['🔔','铃铛'],['🚧','施工中'],['🧠','深度思考'],['📎','附件'],
      ],
    },
    {
      id: 'celebration',
      label: '庆祝',
      emojis: [
        ['🎉','庆祝'],['🎊','撒花'],['🎈','气球'],['🎁','礼物'],['🏆','奖杯'],['🥇','第一名'],['🏅','勋章'],['👑','皇冠'],
        ['❤️','爱心'],['🧡','橙心'],['💛','黄心'],['💚','绿心'],['💙','蓝心'],['💜','紫心'],['💖','闪亮爱心'],['💔','心碎'],
        ['✨','闪耀'],['🌟','亮眼'],['🌈','彩虹'],['☀️','晴朗'],['☕','咖啡'],['🍵','喝茶'],['🍀','幸运'],['🐱','猫咪'],
      ],
    },
  ];
  const ALL_EMOJI_ITEMS = EMOJI_GROUPS.flatMap((g) => g.emojis);
  const NOTIF_KINDS = [
    { value: 'all', label: '全部类型' },
    { value: 'mention', label: '提及我' },
    { value: 'reply', label: '新回复' },
    { value: 'reaction', label: '表情回应' },
    { value: 'status', label: '指派与状态' },
  ];

  const catLabel = (v) => (CATEGORIES.find((x) => x.value === v) || { label: v || '其他' }).label;
  const modLabel = (v) => (MODULES.find((x) => x.value === v) || { label: v || '其他' }).label;
  const modShort = (v) => modLabel(v).replace(/^\d+\s+/, '');

  const ICONS = {
    crosshair: '<svg class="m0-ic" viewBox="0 0 16 16" fill="none" stroke="currentColor" stroke-width="1.6"><circle cx="8" cy="8" r="5.2"/><path d="M8 1.2v2.4M8 12.4v2.4M1.2 8h2.4M12.4 8h2.4"/></svg>',
    board: '<svg class="m0-ic" viewBox="0 0 16 16" fill="none" stroke="currentColor" stroke-width="1.5"><rect x="2" y="2.5" width="12" height="11" rx="2"/><path d="M5.5 2.5v11M8 6h3.5M8 9.2h2.5"/></svg>',
    bell: '<svg class="m0-ic" viewBox="0 0 16 16" fill="none" stroke="currentColor" stroke-width="1.5"><path d="M12.2 10.2c-.6-.7-.9-1.5-.9-2.8V6.2a3.3 3.3 0 1 0-6.6 0v1.2c0 1.3-.3 2.1-.9 2.8l-.6.7h9.6l-.6-.7Z"/><path d="M6.6 12.6a1.5 1.5 0 0 0 2.8 0"/></svg>',
    search: '<svg class="m0-ic" viewBox="0 0 16 16" fill="none" stroke="currentColor" stroke-width="1.5"><circle cx="7.2" cy="7.2" r="4.6"/><path d="m10.8 10.8 3 3"/></svg>',
    plus: '<svg class="m0-ic" viewBox="0 0 16 16" fill="none" stroke="currentColor" stroke-width="1.7"><path d="M8 3v10M3 8h10"/></svg>',
    back: '<svg class="m0-ic" viewBox="0 0 16 16" fill="none" stroke="currentColor" stroke-width="1.6"><path d="M10.5 3.5 6 8l4.5 4.5"/></svg>',
    refresh: '<svg class="m0-ic" viewBox="0 0 16 16" fill="none" stroke="currentColor" stroke-width="1.5"><path d="M13 8a5 5 0 1 1-1.3-3.4M13 2.8v2.6h-2.6"/></svg>',
    caret: '<svg class="m0-select-caret" viewBox="0 0 12 12" fill="none" stroke="currentColor" stroke-width="1.6"><path d="M3 4.5 6 7.5l3-3"/></svg>',
    star: '<svg class="m0-ic" viewBox="0 0 16 16" fill="none" stroke="currentColor" stroke-width="1.5"><path d="m8 2.2 1.8 3.6 4 .6-2.9 2.8.7 4L8 11.3l-3.6 1.9.7-4-2.9-2.8 4-.6L8 2.2Z"/></svg>',
    starFill: '<svg class="m0-ic" viewBox="0 0 16 16" fill="#d97706" stroke="#d97706" stroke-width="1.2"><path d="m8 2.2 1.8 3.6 4 .6-2.9 2.8.7 4L8 11.3l-3.6 1.9.7-4-2.9-2.8 4-.6L8 2.2Z"/></svg>',
    calendar: '<svg class="m0-ic" viewBox="0 0 16 16" fill="none" stroke="currentColor" stroke-width="1.5"><rect x="2" y="3.2" width="12" height="10.5" rx="2"/><path d="M5 1.8v2.4M11 1.8v2.4M2 6.6h12"/></svg>',
    transfer: '<svg class="m0-ic" viewBox="0 0 16 16" fill="none" stroke="currentColor" stroke-width="1.5"><path d="M3 5.5h9.5m0 0L9.8 2.8M12.5 5.5 9.8 8.2M13 10.5H3.5m0 0 2.7-2.7M3.5 10.5l2.7 2.7"/></svg>',
    check: '<svg class="m0-ic" viewBox="0 0 16 16" fill="none" stroke="currentColor" stroke-width="1.7"><path d="m3.5 8.2 3 3 6-6.2"/></svg>',
    chat: '<svg class="m0-ic" viewBox="0 0 16 16" fill="none" stroke="currentColor" stroke-width="1.5"><path d="M3 3.5h10a1.5 1.5 0 0 1 1.5 1.5v6a1.5 1.5 0 0 1-1.5 1.5H7l-3.2 2v-2H3A1.5 1.5 0 0 1 1.5 11V5A1.5 1.5 0 0 1 3 3.5Z"/></svg>',
    reply: '<svg class="m0-ic" viewBox="0 0 16 16" fill="none" stroke="currentColor" stroke-width="1.5"><path d="M6.2 4.5 2.5 8l3.7 3.5M3 8h6.2c2.5 0 4.3 1.5 4.3 4"/></svg>',
    paperclip: '<svg class="m0-ic" viewBox="0 0 16 16" fill="none" stroke="currentColor" stroke-width="1.5"><path d="m11.8 5.2-5.3 5.3a1.8 1.8 0 0 1-2.5-2.5l5.8-5.8a3 3 0 1 1 4.2 4.2L8 12.4a4.2 4.2 0 0 1-6-6l5.3-5.3"/></svg>',
    locate: '<svg class="m0-ic" viewBox="0 0 16 16" fill="none" stroke="currentColor" stroke-width="1.5"><path d="M9.5 2.5h4v4M13.3 2.7 7.5 8.5M6.5 3.5H4a1.5 1.5 0 0 0-1.5 1.5v7A1.5 1.5 0 0 0 4 13.5h7a1.5 1.5 0 0 0 1.5-1.5V9.5"/></svg>',
    send: '<svg class="m0-ic" viewBox="0 0 16 16" fill="none" stroke="currentColor" stroke-width="1.7"><path d="M8 12.8V3.2m0 0L4.2 7M8 3.2 11.8 7"/></svg>',
    trash: '<svg class="m0-ic" viewBox="0 0 16 16" fill="none" stroke="currentColor" stroke-width="1.5"><path d="M3 4.5h10M6 4.5V3h4v1.5M4.5 4.5l.6 8.5h5.8l.6-8.5"/></svg>',
    edit: '<svg class="m0-ic" viewBox="0 0 16 16" fill="none" stroke="currentColor" stroke-width="1.5"><path d="M10.8 2.8 13.2 5.2 5.5 12.9H3.1v-2.4l7.7-7.7Z"/></svg>',
    close: '<svg class="m0-ic" viewBox="0 0 16 16" fill="none" stroke="currentColor" stroke-width="1.7"><path d="m4 4 8 8M12 4l-8 8"/></svg>',
  };

  function stageIconSvg(stage) {
    if (stage === 'closed') {
      return '<svg class="m0-stage-dot" viewBox="0 0 16 16" fill="none"><circle cx="8" cy="8" r="6.2" fill="#ecfdf3" stroke="#16a34a" stroke-width="1.5"/><path d="m5.4 8.2 1.8 1.8 3.6-3.8" stroke="#16a34a" stroke-width="1.6" stroke-linecap="round" stroke-linejoin="round"/></svg>';
    }
    if (stage === 'repairing') {
      return '<svg class="m0-stage-dot" viewBox="0 0 16 16" fill="none"><circle cx="8" cy="8" r="6.2" fill="rgba(30,77,204,0.09)" stroke="#1e4dcc" stroke-width="1.5"/><path d="M8 4.4A3.6 3.6 0 1 1 4.4 8" stroke="#1e4dcc" stroke-width="1.8" stroke-linecap="round"/></svg>';
    }
    if (stage === 'planned') {
      return '<svg class="m0-stage-dot" viewBox="0 0 16 16" fill="none"><circle cx="8" cy="8" r="6.2" fill="rgba(98,80,214,0.1)" stroke="#6250d6" stroke-width="1.5"/><circle cx="8" cy="8" r="2.2" fill="#6250d6"/></svg>';
    }
    return '<svg class="m0-stage-dot" viewBox="0 0 16 16" fill="none"><circle cx="8" cy="8" r="6.2" fill="#fffaeb" stroke="#d97706" stroke-width="1.5"/><circle cx="8" cy="8" r="2" fill="#d97706"/></svg>';
  }

  const LOCAL_USER_KEY = 'm0_reviewer_name_v2';

  const state = {
    user: { name: localStorage.getItem(LOCAL_USER_KEY) || '', role: 'reviewer', verifiedAccount: '' },
    isLocalPreview: false,
    csrfToken: '',
    people: ["Codex"],
    workspaceOpen: false,
    mode: 'detail', // 'detail' | 'create'
    stage: 'all',
    scope: '', // '' | 'assigned' | 'created' | 'watching'
    q: '',
    urgency: '',
    importance: '',
    category: '',
    assignee: '',
    counts: { all: 0, open: 0, closed: 0, unclaimed: 0, repairing: 0, planned: 0 },
    issues: [],
    selectedNumber: null,
    detail: null,
    highlightCommentId: null,
    editingTitle: false,
    editingIssue: false,
    editingCommentId: null,
    replyTo: null, // { id, author, preview }
    composerAttachments: [],
    threadRootId: null,
    threadAttachments: [],
    followUpOpen: false,
    // Create form draft (读取用户记住的默认处理方式)
    draft: {
      title: '',
      description: '',
      module: 'overview',
      category: 'suggestion',
      urgency: 'normal',
      importance: 'normal',
      processMode: localStorage.getItem('m0_default_process_mode') || 'unclaimed', // 'unclaimed' | 'self' | 'assign' | 'planned'
      assignee: localStorage.getItem('m0_default_assignee') || '',
      targets: [],
      attachments: [],
    },
    rememberProcessMode: Boolean(localStorage.getItem('m0_default_process_mode')),
    // Notification Center
    notifOpen: false,
    notifUnreadCount: 0,
    notifItems: [],
    notifUnreadOnly: false,
    notifKind: 'all',
    notifQuery: '',
    notifReactionPref: localStorage.getItem('m0_notif_reactions') !== '0',
    notifSelectedIssue: null,
    notifSelectedEventId: null,
    notifDetail: null,
    notifCheckedIssues: new Set(),
    // Pick mode
    picking: false,
    captureMod: null,
    returnToReportAfterCreate: false,
    returnToNotifAfterCreate: false,
    returnScrollY: 0,
  };

  let activePortalClose = null;
  let activeMentionMenu = null;
  let toastTimer = null;

  function esc(str) {
    return String(str ?? '')
      .replace(/&/g, '&amp;')
      .replace(/</g, '&lt;')
      .replace(/>/g, '&gt;')
      .replace(/"/g, '&quot;');
  }

  function showToast(msg, isError = false) {
    let el = document.getElementById('m0-toast');
    if (!el) {
      el = document.createElement('div');
      el.id = 'm0-toast';
      el.setAttribute('data-local-development-ui', '1');
      document.body.appendChild(el);
    }
    el.className = 'm0-toast' + (isError ? ' is-error' : '');
    el.textContent = msg;
    el.hidden = false;
    clearTimeout(toastTimer);
    toastTimer = setTimeout(() => {
      el.hidden = true;
    }, 2800);
  }

  function formatRelTime(iso) {
    if (!iso) return '';
    const d = new Date(iso);
    if (Number.isNaN(d.getTime())) return iso;
    const diff = Math.max(0, Date.now() - d.getTime());
    if (diff < 60_000) return '刚刚';
    if (diff < 3600_000) return `${Math.floor(diff / 60_000)} 分钟前`;
    if (diff < 86400_000) return `${Math.floor(diff / 3600_000)} 小时前`;
    const m = d.getMonth() + 1;
    const day = d.getDate();
    const hh = String(d.getHours()).padStart(2, '0');
    const mm = String(d.getMinutes()).padStart(2, '0');
    return `${m}月${day}日 ${hh}:${mm}`;
  }

  function formatDateDay(iso) {
    if (!iso) return '';
    const d = new Date(iso);
    if (Number.isNaN(d.getTime())) return '';
    return `${d.getMonth() + 1}月${d.getDate()}日`;
  }

  /* ==================== M0 Markdown + SVG + HTML 安全渲染引擎 ==================== */
  const MD_HTML_TAGS = new Set([
    'p','br','div','span','strong','b','em','i','del','s','u','sub','sup','code','pre',
    'blockquote','hr','h1','h2','h3','h4','h5','h6','ul','ol','li','table','thead','tbody',
    'tfoot','tr','th','td','a','img','details','summary','kbd','mark','figure','figcaption',
    'dl','dt','dd','input',
  ]);
  const MD_SVG_TAGS = new Set([
    'svg','g','defs','symbol','use','marker','clippath','lineargradient','radialgradient',
    'stop','path','rect','circle','ellipse','line','polyline','polygon','text','tspan','title','desc',
  ]);
  const MD_SVG_ATTRS = new Set([
    'xmlns','viewbox','preserveaspectratio','width','height','x','y','x1','y1','x2','y2',
    'cx','cy','r','rx','ry','fx','fy','d','points','dx','dy','transform','fill','fill-opacity',
    'fill-rule','stroke','stroke-width','stroke-opacity','stroke-linecap','stroke-linejoin',
    'stroke-dasharray','stroke-dashoffset','opacity','font-size','font-weight','font-family',
    'letter-spacing','text-anchor','dominant-baseline','alignment-baseline','marker-start',
    'marker-mid','marker-end','markerwidth','markerheight','markerunits','refx','refy','orient',
    'clip-path','clippathunits','gradientunits','gradienttransform','spreadmethod','offset',
    'stop-color','stop-opacity','vector-effect','id','class','style','href','xlink:href',
  ]);
  const MD_SAFE_STYLE_PROPS = new Set([
    'display','flex','flex-direction','flex-wrap','align-items','justify-content','align-self',
    'grid-template-columns','grid-column','gap','row-gap','column-gap','padding','padding-top',
    'padding-right','padding-bottom','padding-left','padding-inline','padding-block','margin',
    'margin-top','margin-right','margin-bottom','margin-left','width','min-width','max-width',
    'height','min-height','max-height','border','border-top','border-right','border-bottom',
    'border-left','border-color','border-width','border-style','border-radius','background',
    'background-color','color','font-size','font-weight','font-family','line-height','text-align',
    'vertical-align','white-space','overflow','overflow-x','overflow-y','box-sizing','opacity',
  ]);
  const MD_SVG_URL_ATTRS = ['marker-start','marker-mid','marker-end','clip-path','fill','stroke'];
  let mdScopeSeq = 0;

  function sanitizeInlineStyle(raw) {
    const safe = [];
    for (const part of String(raw || '').split(';')) {
      const colon = part.indexOf(':');
      if (colon <= 0) continue;
      const prop = part.slice(0, colon).trim().toLowerCase();
      const val = part.slice(colon + 1).trim();
      if (!MD_SAFE_STYLE_PROPS.has(prop) || !val || val.length > 160) continue;
      if (/url\s*\(|expression\s*\(|javascript:|data:|vbscript:|@import|behavior\s*:|-moz-binding|fixed|sticky|absolute/i.test(val)) continue;
      safe.push(`${prop}:${val}`);
    }
    return safe.join(';');
  }

  function isSafeHref(url, isImg = false) {
    const u = String(url || '').trim();
    if (!u) return false;
    if (u.startsWith('/') || u.startsWith('#') || u.startsWith('./')) return true;
    if (/^https?:\/\//i.test(u) || (!isImg && /^mailto:/i.test(u))) return true;
    if (isImg && /^data:image\/(png|jpeg|jpg|webp|gif);base64,/i.test(u)) return true;
    return false;
  }

  function sanitizeRichHtml(rawHtml) {
    const prefix = `m0svg${++mdScopeSeq}_`;
    const parser = new DOMParser();
    const doc = parser.parseFromString(`<div>${String(rawHtml || '')}</div>`, 'text/html');
    const root = doc.body.firstElementChild;
    if (!root) return '';

    function walk(node, inSvg) {
      for (const child of Array.from(node.childNodes)) {
        if (child.nodeType === 3) continue;
        if (child.nodeType !== 1) {
          child.remove();
          continue;
        }
        const tag = child.tagName.toLowerCase();
        const isSvgTag = MD_SVG_TAGS.has(tag);
        const isHtmlTag = MD_HTML_TAGS.has(tag);
        if (!isSvgTag && !isHtmlTag) {
          if (['script','style','iframe','object','embed','link','meta','foreignobject'].includes(tag)) {
            child.remove();
          } else {
            // Unwrap unknown tags safely while preserving text
            walk(child, inSvg);
            while (child.firstChild) node.insertBefore(child.firstChild, child);
            child.remove();
          }
          continue;
        }
        const nowInSvg = inSvg || tag === 'svg';
        for (const attr of Array.from(child.attributes)) {
          const name = attr.name.toLowerCase();
          const val = attr.value;
          if (name.startsWith('on')) {
            child.removeAttribute(attr.name);
            continue;
          }
          if (name === 'style') {
            const cleaned = sanitizeInlineStyle(val);
            if (cleaned) child.setAttribute('style', cleaned);
            else child.removeAttribute('style');
            continue;
          }
          if (nowInSvg) {
            if (!MD_SVG_ATTRS.has(name)) {
              child.removeAttribute(attr.name);
              continue;
            }
            if (name === 'id' && val) {
              child.setAttribute('id', val.startsWith(prefix) ? val : prefix + val);
            } else if (MD_SVG_URL_ATTRS.includes(name) && /^url\(\s*#([^)\s]+)\s*\)$/i.test(val)) {
              child.setAttribute(attr.name, val.replace(/^url\(\s*#([^)\s]+)\s*\)$/i, (_, id) => `url(#${id.startsWith(prefix) ? id : prefix + id})`));
            } else if ((name === 'href' || name === 'xlink:href') && tag === 'use') {
              if (val.startsWith('#')) {
                const id = val.slice(1);
                child.setAttribute('href', '#' + (id.startsWith(prefix) ? id : prefix + id));
              } else {
                child.removeAttribute(attr.name);
              }
            }
          } else {
            if (tag === 'a') {
              if (name === 'href') {
                if (!isSafeHref(val, false)) child.removeAttribute('href');
                else if (/^https?:\/\//i.test(val)) {
                  child.setAttribute('target', '_blank');
                  child.setAttribute('rel', 'noopener noreferrer');
                }
              } else if (!['title','class','target','rel','data-issue-ref'].includes(name)) {
                child.removeAttribute(attr.name);
              }
            } else if (tag === 'img') {
              if (name === 'src') {
                if (!isSafeHref(val, true)) child.removeAttribute('src');
              } else if (!['alt','title','width','height','class','loading'].includes(name)) {
                child.removeAttribute(attr.name);
              }
            } else if (tag === 'input') {
              if (name === 'type' && val !== 'checkbox') {
                child.remove();
                break;
              }
              if (!['type','checked','disabled','class'].includes(name)) child.removeAttribute(attr.name);
            } else {
              if (!['class','title','colspan','rowspan','align','open','start'].includes(name)) {
                child.removeAttribute(attr.name);
              }
            }
          }
        }
        if (tag === 'svg' && !inSvg && !child.getAttribute('width')) {
          const vb = String(child.getAttribute('viewBox') || child.getAttribute('viewbox') || '').trim().split(/[\s,]+/).map(Number);
          if (vb.length === 4 && vb.every(Number.isFinite) && vb[2] > 0 && vb[3] > 0) {
            child.setAttribute('width', String(vb[2]));
          }
        }
        walk(child, nowInSvg);
      }
    }
    walk(root, false);
    return root.innerHTML;
  }

  function highlightCodeText(code) {
    let out = esc(code);
    out = out.replace(/(\/\/[^\n]*|\/\*[\s\S]*?\*\/|&lt;!--[\s\S]*?--&gt;)/g, '<span class="m0-tok-cmt">$1</span>');
    out = out.replace(/(&quot;(?:\\.|[^&]|&(?!quot;))*&quot;|&#39;(?:\\.|[^&]|&(?!#39;))*&#39;)/g, '<span class="m0-tok-str">$1</span>');
    out = out.replace(/\b(const|let|var|function|return|if|else|for|while|async|await|import|export|from|class|def|True|False|None|true|false|null|undefined|SELECT|FROM|WHERE)\b/g, '<span class="m0-tok-kw">$1</span>');
    out = out.replace(/\b(-?\d+(?:\.\d+)?)\b/g, '<span class="m0-tok-num">$1</span>');
    return out;
  }

  function renderInlineMd(raw) {
    const codeSpans = [];
    let s = String(raw || '').replace(/`([^`\n]+)`/g, (_, code) => {
      const idx = codeSpans.push(`<code>${esc(code)}</code>`) - 1;
      return `\u0000CODE${idx}\u0000`;
    });
    // Preserve safe inline raw HTML tags (like <br>, <b>, <span>, <svg>) only when clearly HTML; escape plain text otherwise
    const htmlTokens = [];
    s = s.replace(/<svg\b[\s\S]*?<\/svg>/gi, (m) => {
      const idx = htmlTokens.push(sanitizeRichHtml(m)) - 1;
      return `\u0000HTML${idx}\u0000`;
    });
    s = esc(s);
    // Images: ![alt](url)
    s = s.replace(/!\[([^\]]*)\]\(([^)\s]+)\)/g, (_, alt, url) => {
      const u = url.replace(/&amp;/g, '&');
      return isSafeHref(u, true) ? `<img class="m0-md-img" src="${esc(u)}" alt="${alt}" loading="lazy">` : esc(alt);
    });
    // Links: [label](url)
    s = s.replace(/\[([^\]]+)\]\(([^)\s]+)\)/g, (_, label, url) => {
      const u = url.replace(/&amp;/g, '&');
      return isSafeHref(u, false)
        ? `<a href="${esc(u)}" target="_blank" rel="noopener noreferrer">${label}</a>`
        : label;
    });
    // Bold, Italic, Strike
    s = s.replace(/\*\*([^*\n]+)\*\*/g, '<strong>$1</strong>');
    s = s.replace(/~~([^~\n]+)~~/g, '<del>$1</del>');
    s = s.replace(/(^|[^*])\*([^*\n]+)\*(?!\*)/g, '$1<em>$2</em>');
    // Bare URLs (not inside href="")
    s = s.replace(/(^|[\s(（])((?:https?:\/\/)[^\s<)）]+)/g, '$1<a href="$2" target="_blank" rel="noopener noreferrer">$2</a>');
    // Issue references #12
    s = s.replace(/(^|[\s(（,，、])#(\d{1,5})\b/g, '$1<a href="#issue-$2" class="m0-issue-ref" data-issue-ref="$2">#$2</a>');
    // @mentions
    s = s.replace(/@([\u4e00-\u9fffA-Za-z0-9._-]{1,32})/g, '<span class="m0-mention-chip">@$1</span>');
    // Restore code & inline svg tokens
    s = s.replace(/\u0000HTML(\d+)\u0000/g, (_, i) => htmlTokens[Number(i)] || '');
    s = s.replace(/\u0000CODE(\d+)\u0000/g, (_, i) => codeSpans[Number(i)] || '');
    return s;
  }

  function renderCodeFrameHtml(lang, rawCode) {
    const cleanLang = String(lang || '').trim().toLowerCase();
    const isSvg = cleanLang === 'svg' || ((cleanLang === 'xml' || !cleanLang) && /^\s*<svg\b/i.test(rawCode));
    const isHtml = cleanLang === 'html';
    const canPreview = isSvg || isHtml;
    const label = cleanLang || (isSvg ? 'svg' : 'code');
    const previewLabel = isSvg ? '预览图形' : '预览 HTML';
    const previewHtml = canPreview ? sanitizeRichHtml(rawCode) : '';
    const encodedRaw = encodeURIComponent(rawCode);
    return `
      <div class="m0-code-frame${canPreview ? ' is-previewing' : ''}" data-can-preview="${canPreview ? '1' : '0'}" data-raw="${encodedRaw}">
        <div class="m0-code-head">
          <span class="m0-code-lang">${esc(label)}</span>
          <div class="m0-code-acts">
            ${canPreview ? `<button type="button" class="m0-code-btn" data-md-act="toggle-preview" data-preview-label="${esc(previewLabel)}">查看源码</button>` : ''}
            <button type="button" class="m0-code-btn" data-md-act="fullscreen">全屏</button>
            <button type="button" class="m0-code-btn" data-md-act="copy">复制</button>
          </div>
        </div>
        ${canPreview ? `<div class="m0-code-preview">${previewHtml}</div>` : ''}
        <pre class="m0-code-src"><code>${highlightCodeText(rawCode)}</code></pre>
      </div>
    `;
  }

  function formatBodyHtml(text) {
    let src = String(text || '').replace(/\r\n?/g, '\n');
    if (!src.trim()) return '';
    // Collapse blank lines inside <svg>...</svg> (exact M0 behavior)
    if (src.includes('<svg')) {
      src = src.replace(/<svg\b[\s\S]*?<\/svg>/gi, (b) => b.replace(/\n[ \t]*\n+/g, '\n'));
    }
    const blocks = [];
    // 1. Extract fenced code blocks ```lang ... ```
    src = src.replace(/```([a-zA-Z0-9_-]*)[ \t]*\n([\s\S]*?)```/g, (_, lang, code) => {
      const idx = blocks.push(renderCodeFrameHtml(lang, code.replace(/\n$/, ''))) - 1;
      return `\n\u0000BLK${idx}\u0000\n`;
    });
    // 2. Extract standalone raw <svg>...</svg> blocks
    src = src.replace(/(?:^|\n)[ \t]*(<svg\b[\s\S]*?<\/svg>)[ \t]*(?=\n|$)/gi, (_, svg) => {
      const idx = blocks.push(renderCodeFrameHtml('svg', svg.trim())) - 1;
      return `\n\u0000BLK${idx}\u0000\n`;
    });
    // 3. Extract raw block-level HTML (<div, <table, <details)
    src = src.replace(/(?:^|\n)[ \t]*(<(div|table|details)\b[\s\S]*?<\/\2>)[ \t]*(?=\n|$)/gi, (_, html) => {
      const idx = blocks.push(`<div class="m0-md-rawhtml">${sanitizeRichHtml(html.trim())}</div>`) - 1;
      return `\n\u0000BLK${idx}\u0000\n`;
    });

    const lines = src.split('\n');
    const out = [];
    let i = 0;
    while (i < lines.length) {
      const line = lines[i];
      if (!line.trim()) { i++; continue; }
      const blkMatch = line.trim().match(/^\u0000BLK(\d+)\u0000$/);
      if (blkMatch) {
        out.push(blocks[Number(blkMatch[1])] || '');
        i++;
        continue;
      }
      // Heading
      const hMatch = line.match(/^(#{1,6})\s+(.+)$/);
      if (hMatch) {
        const lvl = hMatch[1].length;
        out.push(`<h${lvl} class="m0-md-h m0-md-h${lvl}">${renderInlineMd(hMatch[2])}</h${lvl}>`);
        i++;
        continue;
      }
      // HR
      if (/^[-*_]{3,}\s*$/.test(line.trim())) {
        out.push('<hr class="m0-md-hr">');
        i++;
        continue;
      }
      // GFM Table
      if (line.includes('|') && i + 1 < lines.length && /^\s*\|?\s*:?-{3,}:?\s*(\|\s*:?-{3,}:?\s*)+\|?\s*$/.test(lines[i + 1])) {
        const splitRow = (r) => r.trim().replace(/^\|/, '').replace(/\|$/, '').split('|').map((c) => c.trim());
        const headers = splitRow(line);
        i += 2;
        const rows = [];
        while (i < lines.length && lines[i].includes('|') && lines[i].trim()) {
          rows.push(splitRow(lines[i]));
          i++;
        }
        const ths = headers.map((h) => `<th>${renderInlineMd(h)}</th>`).join('');
        const trs = rows.map((r) => `<tr>${headers.map((_, idx) => `<td>${renderInlineMd(r[idx] || '')}</td>`).join('')}</tr>`).join('');
        out.push(`<div class="m0-md-table-wrap"><table class="m0-md-table"><thead><tr>${ths}</tr></thead><tbody>${trs}</tbody></table></div>`);
        continue;
      }
      // Blockquote
      if (/^\s*>\s?/.test(line)) {
        const qLines = [];
        while (i < lines.length && /^\s*>\s?/.test(lines[i])) {
          qLines.push(lines[i].replace(/^\s*>\s?/, ''));
          i++;
        }
        out.push(`<blockquote class="m0-md-quote">${qLines.map((l) => renderInlineMd(l)).join('<br>')}</blockquote>`);
        continue;
      }
      // Unordered / Task list
      if (/^\s*[-*+]\s+/.test(line)) {
        const items = [];
        while (i < lines.length && /^\s*[-*+]\s+/.test(lines[i])) {
          const itemTxt = lines[i].replace(/^\s*[-*+]\s+/, '');
          const task = itemTxt.match(/^\[([ xX])\]\s+(.*)$/);
          if (task) {
            const checked = task[1].toLowerCase() === 'x';
            items.push(`<li class="m0-md-task"><input type="checkbox" disabled${checked ? ' checked' : ''}><span>${renderInlineMd(task[2])}</span></li>`);
          } else {
            items.push(`<li>${renderInlineMd(itemTxt)}</li>`);
          }
          i++;
        }
        out.push(`<ul class="m0-md-ul">${items.join('')}</ul>`);
        continue;
      }
      // Ordered list
      if (/^\s*\d+\.\s+/.test(line)) {
        const items = [];
        while (i < lines.length && /^\s*\d+\.\s+/.test(lines[i])) {
          items.push(`<li>${renderInlineMd(lines[i].replace(/^\s*\d+\.\s+/, ''))}</li>`);
          i++;
        }
        out.push(`<ol class="m0-md-ol">${items.join('')}</ol>`);
        continue;
      }
      // Paragraph
      const pLines = [];
      while (
        i < lines.length &&
        lines[i].trim() &&
        !/^\u0000BLK\d+\u0000$/.test(lines[i].trim()) &&
        !/^(#{1,6}\s+|[-*_]{3,}\s*$|\s*>\s?|\s*[-*+]\s+|\s*\d+\.\s+)/.test(lines[i])
      ) {
        pLines.push(lines[i]);
        i++;
      }
      out.push(`<p class="m0-md-p">${pLines.map((l) => renderInlineMd(l)).join('<br>')}</p>`);
    }
    return `<div class="m0-md">${out.join('')}</div>`;
  }

  function openCodeFullscreen(frameEl) {
    const raw = decodeURIComponent(frameEl.getAttribute('data-raw') || '');
    const canPreview = frameEl.getAttribute('data-can-preview') === '1';
    const isPreviewing = frameEl.classList.contains('is-previewing');
    const lang = frameEl.querySelector('.m0-code-lang')?.textContent || 'code';
    const overlay = document.createElement('div');
    overlay.className = 'm0-code-fs-overlay';
    overlay.setAttribute('data-local-development-ui', '1');
    overlay.innerHTML = `
      <div class="m0-code-fs-card">
        <div class="m0-code-fs-head">
          <strong>${esc(lang)} · 全屏查看</strong>
          <button type="button" class="m0-btn is-sm is-ghost" data-fs-close="1">关闭</button>
        </div>
        <div class="m0-code-fs-body">
          ${canPreview && isPreviewing ? `<div class="m0-code-preview is-fs">${sanitizeRichHtml(raw)}</div>` : `<pre class="m0-code-src is-fs"><code>${highlightCodeText(raw)}</code></pre>`}
        </div>
      </div>
    `;
    const close = () => {
      overlay.remove();
      document.removeEventListener('keydown', onKey);
    };
    const onKey = (e) => { if (e.key === 'Escape') close(); };
    overlay.addEventListener('click', (e) => {
      if (e.target === overlay || e.target.closest('[data-fs-close]')) close();
    });
    document.addEventListener('keydown', onKey);
    document.body.appendChild(overlay);
  }

  // Global delegated handler for Markdown/SVG/HTML code frames, #issue refs, and inline images
  document.addEventListener('click', async (e) => {
    const ref = e.target.closest('a[data-issue-ref]');
    if (ref) {
      e.preventDefault();
      const num = Number(ref.getAttribute('data-issue-ref'));
      if (num > 0) openWorkspace('detail', num);
      return;
    }
    const img = e.target.closest('img.m0-md-img');
    if (img && img.src) {
      e.preventDefault();
      openLightbox(img.src);
      return;
    }
    const btn = e.target.closest('button[data-md-act]');
    if (!btn) return;
    const frame = btn.closest('.m0-code-frame');
    if (!frame) return;
    const act = btn.getAttribute('data-md-act');
    if (act === 'toggle-preview') {
      const nextPreview = !frame.classList.contains('is-previewing');
      frame.classList.toggle('is-previewing', nextPreview);
      btn.textContent = nextPreview ? '查看源码' : (btn.getAttribute('data-preview-label') || '预览');
    } else if (act === 'fullscreen') {
      openCodeFullscreen(frame);
    } else if (act === 'copy') {
      const raw = decodeURIComponent(frame.getAttribute('data-raw') || '');
      try {
        await navigator.clipboard.writeText(raw);
        const orig = btn.textContent;
        btn.textContent = '已复制';
        setTimeout(() => { btn.textContent = orig; }, 1400);
      } catch {
        showToast('复制失败，请手动选中复制', true);
      }
    }
  });

  function avatarInitial(name) {
    const raw = String(name || '').trim();
    if (!raw) return '?';
    const clean = raw.replace(/[（(].*?[)）]/g, '').trim();
    const words = clean.split(/[\s._-]+/).filter(Boolean);
    if (words.length >= 2 && /^[A-Za-z]/.test(words[0])) {
      return (words[0][0] + words[words.length - 1][0]).toUpperCase();
    }
    if (/^[A-Za-z0-9]+$/.test(clean)) {
      return clean.slice(0, 2).toUpperCase();
    }
    return clean.slice(0, 1).toUpperCase();
  }

  function isAssistantName(name) {
    const s = String(name || '').trim();
    return s === 'AI 助手' || s === 'AI助手' || s === '评审助理';
  }

  function displayPersonName(name) {
    return isAssistantName(name) ? '评审助理' : String(name || '').trim();
  }

  function avatarInnerHtml(name) {
    return esc(avatarInitial(name));
  }

  function makeAvatarEl(name, alt = false) {
    const av = document.createElement('div');
    av.className = 'm0-avatar' + (alt ? ' is-alt' : '');
    av.innerHTML = avatarInnerHtml(name);
    return av;
  }

  function formatReactionUsers(users) {
    if (!users || !users.length) return '';
    if (users.length <= 3) return users.join('、');
    return `${users.slice(0, 2).join('、')} 等 ${users.length} 人`;
  }

  function ensureNamedUser() {
    if (!state.isLocalPreview || (state.user.name && state.user.name.trim())) {
      return Promise.resolve(true);
    }
    return new Promise((resolve) => {
      const backdrop = document.createElement('div');
      backdrop.className = 'm0-modal-backdrop';
      backdrop.setAttribute('data-local-development-ui', '1');
      const dlg = document.createElement('div');
      dlg.className = 'm0-dialog';
      dlg.innerHTML = '<div class="m0-modal-head"><h3>请填写你自己的姓名</h3></div>';
      const body = document.createElement('div');
      body.className = 'm0-dialog-body';
      body.innerHTML = '<div style="font-size:12px;color:#4a5668;line-height:1.6;">这里选的是<b>你本人（提意见的人）</b>。选好后浏览器会记住，问题处理完成后你能第一时间收到右上角通知。</div>';

      const nameIn = document.createElement('input');
      nameIn.type = 'text';
      nameIn.className = 'm0-input';
      nameIn.placeholder = '输入你自己的姓名，或在下方点选自己';
      body.appendChild(nameIn);

      const chipWrap = document.createElement('div');
      chipWrap.style.cssText = 'display:flex;flex-wrap:wrap;gap:6px;max-height:160px;overflow-y:auto;';
      const cleanPeople = state.people.filter((p) => p && !p.includes('维护端'));
      cleanPeople.forEach((p) => {
        const b = document.createElement('button');
        b.type = 'button';
        b.className = 'm0-btn is-sm';
        b.textContent = p;
        b.addEventListener('click', () => {
          nameIn.value = p;
          confirmName();
        });
        chipWrap.appendChild(b);
      });
      body.appendChild(chipWrap);

      const foot = document.createElement('div');
      foot.className = 'm0-dialog-foot';
      const cancelB = document.createElement('button');
      cancelB.type = 'button';
      cancelB.className = 'm0-btn';
      cancelB.textContent = '稍后再选';
      cancelB.addEventListener('click', () => {
        backdrop.remove();
        resolve(false);
      });
      const okB = document.createElement('button');
      okB.type = 'button';
      okB.className = 'm0-btn is-primary';
      okB.textContent = '确认并继续';
      async function confirmName() {
        const val = nameIn.value.trim().slice(0, 32);
        if (!val) {
          showToast('请输入或选择一个姓名', true);
          nameIn.focus();
          return;
        }
        state.user.name = val;
        state.user.role = val===state.localOwner?'owner':'reviewer';
        localStorage.setItem(LOCAL_USER_KEY, val);
        if (!state.people.includes(val)) state.people.unshift(val);
        backdrop.remove();
        updateSidebarBadges();
        showToast(`当前身份已设为「${val}」`);
        await Promise.all([refreshIssues({ keepSelection: true }), refreshNotifications()]);
        if (state.workspaceOpen) renderWorkspace();
        resolve(true);
      }
      okB.addEventListener('click', confirmName);
      nameIn.addEventListener('keydown', (e) => {
        if (e.key === 'Enter' && !e.isComposing) {
          e.preventDefault();
          confirmName();
        }
      });
      foot.append(cancelB, okB);
      dlg.append(body, foot);
      backdrop.appendChild(dlg);
      document.body.appendChild(backdrop);
      setTimeout(() => nameIn.focus(), 0);
    });
  }

  async function api(path, options = {}) {
    const method = (options.method || 'GET').toUpperCase();
    const headers = { ...(options.headers || {}) };
    if (state.isLocalPreview && state.user.name) {
      headers['X-M0-User'] = encodeURIComponent(state.user.name);
    }
    if (state.csrfToken && !['GET', 'HEAD'].includes(method)) {
      headers['x-csrf-token'] = state.csrfToken;
    }
    if (options.json !== undefined) {
      headers['Content-Type'] = 'application/json';
    }
    const resp = await fetch(path, {
      method,
      headers,
      body: options.json !== undefined ? JSON.stringify(options.json) : options.body,
      credentials: 'same-origin',
    });
    if (!resp.ok) {
      let msg = `请求失败 (${resp.status})`;
      try {
        const err = await resp.json();
        if (err?.message) msg = err.message;
      } catch { /* ignore */ }
      throw new Error(msg);
    }
    const ct = resp.headers.get('content-type') || '';
    if (ct.includes('application/json')) return resp.json();
    return resp.text();
  }

  async function uploadFile(file) {
    const buf = await file.arrayBuffer();
    const name = encodeURIComponent(file.name || `screenshot-${Date.now()}.png`);
    const type = encodeURIComponent(file.type || 'image/png');
    const res = await api(`/api/v1/platform-feedback/attachments?name=${name}&type=${type}`, {
      method: 'POST',
      headers: { 'Content-Type': file.type || 'application/octet-stream' },
      body: buf,
    });
    return res.file;
  }

  function openLightbox(src) {
    const box = document.createElement('div');
    box.className = 'm0-lightbox';
    box.setAttribute('data-local-development-ui', '1');
    box.innerHTML = `<img src="${esc(src)}" alt="放大预览">`;
    const close = () => {
      box.remove();
      document.removeEventListener('keydown', onKey);
    };
    const onKey = (e) => {
      if (e.key === 'Escape') close();
    };
    box.addEventListener('click', close);
    document.addEventListener('keydown', onKey);
    document.body.appendChild(box);
  }

  /* ==================== 自定义 Portal 下拉框 (严禁原生 <select>) ==================== */
  function closePortal() {
    if (activePortalClose) {
      activePortalClose();
      activePortalClose = null;
    }
  }

  function openPortalMenu(anchorEl, options, currentValue, onSelect, { searchable = false, placeholder = '搜索…' } = {}) {
    closePortal();
    const menu = document.createElement('div');
    menu.className = 'm0-portal-menu';
    menu.setAttribute('data-local-development-ui', '1');

    let query = '';
    let searchEl = null;
    if (searchable || options.length > 7) {
      searchEl = document.createElement('input');
      searchEl.className = 'm0-portal-search';
      searchEl.type = 'text';
      searchEl.placeholder = placeholder;
      menu.appendChild(searchEl);
    }

    const listEl = document.createElement('div');
    listEl.className = 'm0-portal-list';
    menu.appendChild(listEl);

    function renderList() {
      const q = query.trim().toLowerCase();
      listEl.innerHTML = '';
      const filtered = options.filter((opt) => !q || String(opt.label).toLowerCase().includes(q));
      if (!filtered.length) {
        const empty = document.createElement('div');
        empty.style.cssText = 'padding:8px;font-size:11.5px;color:#8792a6;text-align:center;';
        empty.textContent = '无匹配项';
        listEl.appendChild(empty);
        return;
      }
      filtered.forEach((opt) => {
        const btn = document.createElement('button');
        btn.type = 'button';
        btn.className = 'm0-portal-opt' + (opt.value === currentValue ? ' is-selected' : '');
        btn.innerHTML = `<span>${esc(opt.label)}</span>${opt.value === currentValue ? ICONS.check : ''}`;
        btn.addEventListener('click', (e) => {
          e.stopPropagation();
          closePortal();
          onSelect(opt.value, opt);
        });
        listEl.appendChild(btn);
      });
    }

    renderList();
    document.body.appendChild(menu);

    const rect = anchorEl.getBoundingClientRect();
    const menuW = Math.max(rect.width, 164);
    menu.style.minWidth = `${menuW}px`;
    const mh = menu.offsetHeight || 220;
    const spaceBelow = window.innerHeight - rect.bottom - 12;
    const top = spaceBelow < mh && rect.top > mh ? Math.max(8, rect.top - mh - 4) : Math.min(window.innerHeight - mh - 8, rect.bottom + 4);
    const left = Math.min(window.innerWidth - menuW - 8, Math.max(8, rect.left));
    menu.style.top = `${top}px`;
    menu.style.left = `${left}px`;

    if (searchEl) {
      searchEl.addEventListener('input', () => {
        query = searchEl.value;
        renderList();
      });
      setTimeout(() => searchEl.focus(), 0);
    }

    const onDocDown = (e) => {
      if (!menu.contains(e.target) && !anchorEl.contains(e.target)) closePortal();
    };
    const onKey = (e) => {
      if (e.key === 'Escape') closePortal();
    };
    setTimeout(() => {
      document.addEventListener('mousedown', onDocDown);
      document.addEventListener('keydown', onKey);
    }, 0);

    activePortalClose = () => {
      menu.remove();
      document.removeEventListener('mousedown', onDocDown);
      document.removeEventListener('keydown', onKey);
    };
  }

  function makeSelectButton({ options, value, placeholder = '请选择', compact = false, full = false, activeFilter = false, searchable = false, onChange, prefix = '' }) {
    const current = options.find((o) => o.value === value);
    const btn = document.createElement('button');
    btn.type = 'button';
    btn.className = 'm0-select-btn' + (compact ? ' is-compact' : '') + (full ? ' is-full' : '') + (activeFilter ? ' is-active-filter' : '');
    const text = current ? `${prefix}${current.label}` : placeholder;
    btn.innerHTML = `<span class="m0-select-label">${esc(text)}</span>${ICONS.caret}`;
    btn.addEventListener('click', (e) => {
      e.stopPropagation();
      openPortalMenu(btn, options, value, (nextVal) => onChange(nextVal), { searchable });
    });
    return btn;
  }

  function openEmojiPopover(anchorEl, mineSet, onPick) {
    closePortal();
    const menu = document.createElement('div');
    menu.className = 'm0-portal-menu m0-emoji-popover';
    menu.setAttribute('data-local-development-ui', '1');

    let activeGroup = 'all';
    let query = '';

    const searchWrap = document.createElement('div');
    searchWrap.className = 'm0-emoji-search-wrap';
    const searchIn = document.createElement('input');
    searchIn.type = 'text';
    searchIn.className = 'm0-emoji-search';
    searchIn.placeholder = '搜索表情（如 赞、庆祝、修复）…';
    searchWrap.appendChild(searchIn);

    const tabs = document.createElement('div');
    tabs.className = 'm0-emoji-tabs';
    const tabDefs = [{ id: 'all', label: '全部' }, ...EMOJI_GROUPS.map((g) => ({ id: g.id, label: g.label }))];
    const gridWrap = document.createElement('div');
    gridWrap.className = 'm0-emoji-scroll';

    function renderEmojis() {
      gridWrap.innerHTML = '';
      const q = query.trim().toLowerCase();
      if (q) {
        const hits = ALL_EMOJI_ITEMS.filter(([em, name]) => em.includes(q) || name.toLowerCase().includes(q));
        if (!hits.length) {
          gridWrap.innerHTML = '<div class="m0-emoji-empty">未找到匹配表情</div>';
          return;
        }
        const g = document.createElement('div');
        g.className = 'm0-emoji-grid';
        hits.forEach(([em, name]) => {
          const b = document.createElement('button');
          b.type = 'button';
          b.title = name;
          b.className = 'm0-emoji-cell' + (mineSet && mineSet.has(em) ? ' is-mine' : '');
          b.textContent = em;
          b.addEventListener('click', (e) => { e.stopPropagation(); closePortal(); onPick(em); });
          g.appendChild(b);
        });
        gridWrap.appendChild(g);
        return;
      }
      const groupsToShow = activeGroup === 'all' ? EMOJI_GROUPS : EMOJI_GROUPS.filter((g) => g.id === activeGroup);
      groupsToShow.forEach((grp) => {
        if (activeGroup === 'all') {
          const title = document.createElement('div');
          title.className = 'm0-emoji-grp-title';
          title.textContent = grp.label;
          gridWrap.appendChild(title);
        }
        const g = document.createElement('div');
        g.className = 'm0-emoji-grid';
        grp.emojis.forEach(([em, name]) => {
          const b = document.createElement('button');
          b.type = 'button';
          b.title = name;
          b.className = 'm0-emoji-cell' + (mineSet && mineSet.has(em) ? ' is-mine' : '');
          b.textContent = em;
          b.addEventListener('click', (e) => { e.stopPropagation(); closePortal(); onPick(em); });
          g.appendChild(b);
        });
        gridWrap.appendChild(g);
      });
    }

    tabDefs.forEach((td) => {
      const tb = document.createElement('button');
      tb.type = 'button';
      tb.className = 'm0-emoji-tab' + (td.id === activeGroup ? ' is-active' : '');
      tb.textContent = td.label;
      tb.addEventListener('click', (e) => {
        e.stopPropagation();
        activeGroup = td.id;
        tabs.querySelectorAll('.m0-emoji-tab').forEach((x) => x.classList.toggle('is-active', x === tb));
        renderEmojis();
      });
      tabs.appendChild(tb);
    });

    searchIn.addEventListener('input', () => {
      query = searchIn.value;
      renderEmojis();
    });

    menu.append(searchWrap, tabs, gridWrap);
    renderEmojis();
    document.body.appendChild(menu);
    const rect = anchorEl.getBoundingClientRect();
    const top = rect.top > 310 ? rect.top - menu.offsetHeight - 6 : rect.bottom + 6;
    const left = Math.min(window.innerWidth - menu.offsetWidth - 10, Math.max(8, rect.left - 80));
    menu.style.top = `${Math.max(8, top)}px`;
    menu.style.left = `${left}px`;
    setTimeout(() => searchIn.focus(), 20);

    const onDocDown = (e) => {
      if (!menu.contains(e.target) && !anchorEl.contains(e.target)) closePortal();
    };
    const onKey = (e) => {
      if (e.key === 'Escape') closePortal();
    };
    setTimeout(() => {
      document.addEventListener('mousedown', onDocDown);
      document.addEventListener('keydown', onKey);
    }, 0);
    activePortalClose = () => {
      menu.remove();
      document.removeEventListener('mousedown', onDocDown);
      document.removeEventListener('keydown', onKey);
    };
  }

  /* ==================== @提及自动补全 ==================== */
  function closeMentionMenu() {
    if (activeMentionMenu) {
      activeMentionMenu.remove();
      activeMentionMenu = null;
    }
  }

  function attachMentionAutocomplete(textarea) {
    let activeIdx = 0;
    let matches = [];
    let tokenStart = -1;

    function updateMenu() {
      const pos = textarea.selectionStart || 0;
      const before = textarea.value.slice(0, pos);
      const m = /(?:^|[\s\n])@([\u4e00-\u9fffA-Za-z0-9._-]{0,20})$/.exec(before);
      if (!m) {
        closeMentionMenu();
        return;
      }
      const kw = m[1].toLowerCase();
      tokenStart = pos - m[1].length - 1;
      matches = state.people.filter((p) => !kw || p.toLowerCase().includes(kw)).slice(0, 8);
      if (!matches.length) {
        closeMentionMenu();
        return;
      }
      activeIdx = Math.min(activeIdx, matches.length - 1);
      if (!activeMentionMenu) {
        activeMentionMenu = document.createElement('div');
        activeMentionMenu.className = 'm0-mention-menu';
        activeMentionMenu.setAttribute('data-local-development-ui', '1');
        document.body.appendChild(activeMentionMenu);
      }
      const rect = textarea.getBoundingClientRect();
      activeMentionMenu.innerHTML = '';
      matches.forEach((name, idx) => {
        const btn = document.createElement('button');
        btn.type = 'button';
        btn.className = 'm0-mention-opt' + (idx === activeIdx ? ' is-active' : '');
        btn.innerHTML = `<span class="m0-avatar is-alt" style="width:20px;height:20px;font-size:9.5px;">${avatarInnerHtml(name)}</span><span>${esc(name)}</span>`;
        btn.addEventListener('mousedown', (e) => {
          e.preventDefault();
          insertMention(name);
        });
        activeMentionMenu.appendChild(btn);
      });
      const mh = activeMentionMenu.offsetHeight || 180;
      const top = rect.top > mh + 12 ? rect.top - mh - 6 : rect.bottom + 6;
      activeMentionMenu.style.top = `${Math.max(8, top)}px`;
      activeMentionMenu.style.left = `${Math.min(window.innerWidth - 220, Math.max(8, rect.left + 8))}px`;
    }

    function insertMention(name) {
      const pos = textarea.selectionStart || 0;
      const before = textarea.value.slice(0, tokenStart);
      const after = textarea.value.slice(pos);
      const inserted = `@${name} `;
      textarea.value = before + inserted + after;
      const nextPos = before.length + inserted.length;
      textarea.setSelectionRange(nextPos, nextPos);
      textarea.dispatchEvent(new Event('input'));
      closeMentionMenu();
      textarea.focus();
    }

    textarea.addEventListener('input', updateMenu);
    textarea.addEventListener('click', updateMenu);
    textarea.addEventListener('blur', () => setTimeout(closeMentionMenu, 140));
    textarea.addEventListener('keydown', (e) => {
      if (!activeMentionMenu || !matches.length) return;
      if (e.key === 'ArrowDown') {
        e.preventDefault();
        activeIdx = (activeIdx + 1) % matches.length;
        updateMenu();
      } else if (e.key === 'ArrowUp') {
        e.preventDefault();
        activeIdx = (activeIdx - 1 + matches.length) % matches.length;
        updateMenu();
      } else if (e.key === 'Enter' || e.key === 'Tab') {
        e.preventDefault();
        insertMention(matches[activeIdx]);
      } else if (e.key === 'Escape') {
        closeMentionMenu();
      }
    });
  }

  /* ==================== 数据加载与刷新 ==================== */
  async function loadSession() {
    const savedLocal = localStorage.getItem(LOCAL_USER_KEY);
    const response=await fetch('/api/auth/me',{credentials:'same-origin'});
    const data=await response.json().catch(()=>null);
    state.loginUrl=data?.loginUrl || '';
    state.accessMessage=data?.message || '';
    state.isLocalPreview=Boolean(data?.isLocalPreview);
    if(!response.ok || !data?.user){state.user.name='';return false;}
    const dir=await api('/api/v1/directory').catch(()=>null);
    if (data?.user) {
      state.csrfToken = data.csrfToken || '';
      state.isLocalPreview = Boolean(data.isLocalPreview);
      if (state.isLocalPreview) {
        // 本地/开放模式：只使用浏览器已选姓名，绝不替其他同事默认套用他人名字
        state.localOwner=data.user.name;
        state.user = {
          name: savedLocal || data.user.name || '',
          role: (savedLocal || data.user.name) === data.user.name ? (data.user.role || 'owner') : 'reviewer',
          verifiedAccount: savedLocal ? `local:${savedLocal}` : '',
        };
      } else {
        state.user = data.user;
      }
    }
    state.people = Array.from(new Set([state.user.name,"Codex",...(dir?.people || [])]));
    return true;
  }

  async function refreshIssues({ keepSelection = true } = {}) {
    const qs = new URLSearchParams();
    if (state.stage && state.stage !== 'all') qs.set('stage', state.stage);
    if (state.scope) qs.set('scope', state.scope);
    if (state.q.trim()) qs.set('q', state.q.trim());
    if (state.urgency) qs.set('urgency', state.urgency);
    if (state.importance) qs.set('importance', state.importance);
    if (state.category) qs.set('category', state.category);
    if (state.assignee) qs.set('assignee', state.assignee);
    if (state.user.name) qs.set('viewer', state.user.name);

    const data = await api(`/api/v1/improvement-issues?${qs.toString()}`);
    state.counts = data.counts || state.counts;
    state.issues = data.issues || [];
    if (Array.isArray(data.people) && data.people.length) state.people = data.people;

    updateSidebarBadges();
    if (state.workspaceOpen) {
      if (state.mode === 'detail') {
        if (!keepSelection || !state.selectedNumber) {
          if (state.issues.length) {
            state.selectedNumber = state.issues[0].number;
            await loadIssueDetail(state.selectedNumber);
          } else {
            state.selectedNumber = null;
            state.detail = null;
          }
        } else if (state.selectedNumber) {
          await loadIssueDetail(state.selectedNumber, { silentNotFound: true });
        }
      }
      renderWorkspace();
    }
  }

  async function loadIssueDetail(number, { silentNotFound = false } = {}) {
    try {
      const qs = state.user.name ? `?viewer=${encodeURIComponent(state.user.name)}` : '';
      state.detail = await api(`/api/v1/improvement-issues/${number}${qs}`);
      state.selectedNumber = number;
    } catch (err) {
      if (!silentNotFound) showToast(err.message, true);
      state.detail = null;
      state.selectedNumber = null;
    }
  }

  async function refreshNotifications() {
    if (!state.user.name) return;
    try {
      const qs = new URLSearchParams({ user: state.user.name });
      const data = await api(`/api/v1/notifications?${qs.toString()}`);
      state.notifItems = data.items || [];
      const effectiveItems = state.notifReactionPref
        ? state.notifItems
        : state.notifItems.filter((x) => x.kind !== 'reaction');
      state.notifUnreadCount = effectiveItems.filter((x) => !x.read).length;
      updateSidebarBadges();
      if (state.notifOpen) renderNotifModal();
    } catch { /* ignore */ }
  }

  /* ==================== 左侧栏嵌入式入口 & 徽标 ==================== */
  let signedIn = false;
  let workspaceEl = null;
  let notifModalBackdrop = null;

  function requestLogin(channel) {
    if(!state.loginUrl){
      showToast(state.accessMessage||'工单服务暂不可用，请刷新重试',true);
      return;
    }
    const url=new URL(state.loginUrl,location.origin);
    if(url.origin!==location.origin||url.pathname!=='/signin-with-chatgpt')return;
    url.searchParams.set('return_to',location.pathname+location.search+location.hash);
    sessionStorage.setItem('jj-ticket-action',channel);
    window.open(url.href,'_top');
  }

  async function activate(channel) {
    if(!signedIn)return requestLogin(channel);
    try {
      if(channel==='pick')startPickMode();
      else if(channel==='notif')await openNotifModal();
      else await openWorkspace('detail');
    }catch(error){
      if(state.workspaceOpen)closeWorkspace();
      showToast(error.message||'工单打开失败',true);
    }
  }

  function updateSidebarBadges() {
    const openCnt = Number(state.counts?.open || 0);
    const unreadCnt = Number(state.notifUnreadCount || 0);
    window.marketTickets={open:activate,counts:{open:openCnt,unread:unreadCnt}};
    window.dispatchEvent(new Event('market-tickets-ready'));
    const ut = document.getElementById('m0-dock-user-text');
    if (ut) ut.textContent = state.user.name || '未选姓名';
    const ml = document.getElementById('m0-dock-mode-label');
    if (ml) ml.textContent = state.isLocalPreview ? (state.user.name ? '切换' : '去选择') : '已认证';

    const mi = document.getElementById('m0-m-issues-cnt');
    if (mi) mi.textContent = String(openCnt);
    const mn = document.getElementById('m0-m-notif-cnt');
    if (mn) mn.textContent = String(unreadCnt);

    const trBar = document.getElementById('m0-topright-bar');
    if (trBar) trBar.hidden = state.workspaceOpen;
    const dockIssuesBtn = document.getElementById('m0-dock-issues');
    if (dockIssuesBtn) dockIssuesBtn.classList.toggle('is-active', state.workspaceOpen);
    const topNotifBadge = document.getElementById('m0-ws-notif-badge');
    if (topNotifBadge) {
      topNotifBadge.textContent = unreadCnt > 99 ? '99+' : String(unreadCnt);
      topNotifBadge.classList.toggle('is-zero', unreadCnt === 0);
    }
  }

  /* ==================== 页面点选与红框截图 ==================== */
  function buildSelector(el) {
    if (!el || el === document.body) return 'body';
    if (el.id) return `#${CSS.escape(el.id)}`;
    const anchor = el.getAttribute('data-mark-anchor');
    if (anchor) return `[data-mark-anchor="${anchor}"]`;
    const parts = [];
    let cur = el;
    for (let depth = 0; cur && cur !== document.body && depth < 5; depth++) {
      if (cur.id) {
        parts.unshift(`#${CSS.escape(cur.id)}`);
        break;
      }
      const tag = cur.tagName.toLowerCase();
      const parent = cur.parentElement;
      if (!parent) {
        parts.unshift(tag);
        break;
      }
      const siblings = Array.from(parent.children).filter((c) => c.tagName === cur.tagName);
      const idx = siblings.indexOf(cur) + 1;
      parts.unshift(siblings.length > 1 ? `${tag}:nth-of-type(${idx})` : tag);
      cur = parent;
    }
    return parts.join(' > ');
  }

  function detectSectionModule(el) {
    const key = el.closest?.('section.slide')?.dataset.nav || document.querySelector('section.slide.active')?.dataset.nav;
    return MODULES.some(m => m.value === key) ? key : 'overview';
  }

  function elementLabel(el) {
    const mod = modShort(detectSectionModule(el));
    const heading = el.querySelector?.('h1,h2,h3,h4,strong')?.textContent?.trim();
    const text = (heading || el.innerText || '').replace(/\s+/g, ' ').trim().slice(0, 36);
    return text ? `${mod} · ${text}` : `${mod} · <${el.tagName.toLowerCase()}>`;
  }

  let pickCleanup = null;

  function stopPickMode() {
    state.picking = false;
    if (pickCleanup) {
      pickCleanup();
      pickCleanup = null;
    }
  }

  function startPickMode({ keepDraft = false } = {}) {
    if (state.picking) return;
    if (!keepDraft) {
      state.draft.targets = [];
      state.draft.attachments = [];
    }
    const pickedFromWorkspace = state.workspaceOpen;
    const pickedFromNotif = state.notifOpen;
    const savedScrollY = window.scrollY;

    if (!state.captureMod) {
      import('./capture.mjs').then((m) => {
        state.captureMod = m;
      }).catch(() => {});
    }

    state.picking = true;
    const banner = document.createElement('div');
    banner.className = 'm0-pick-banner';
    banner.setAttribute('data-local-development-ui', '1');
    banner.setAttribute('data-m0-pick-ignore', '1');
    banner.innerHTML = `
      <span class="m0-pick-banner-dot"></span>
      <span>点选当前页面或工单中心任意区域截图提意见 · 按 Esc 退出</span>
      <button type="button" id="m0-pick-skip">直接新建</button>
      <button type="button" id="m0-pick-cancel">取消</button>
    `;
    const box = document.createElement('div');
    box.className = 'm0-pick-box';
    box.setAttribute('data-local-development-ui', '1');
    box.setAttribute('data-m0-pick-ignore', '1');
    box.style.display = 'none';
    const tag = document.createElement('div');
    tag.className = 'm0-pick-tag';
    tag.setAttribute('data-local-development-ui', '1');
    tag.setAttribute('data-m0-pick-ignore', '1');
    tag.style.display = 'none';

    document.body.append(banner, box, tag);

    let hovered = null;
    let hoveredDoc = document;
    let hoveredFrame = null;

    function isOwnUi(node) {
      return Boolean(node && node.closest && node.closest('[data-m0-pick-ignore]'));
    }

    function showPickOverlay(target, doc, frameEl) {
      hovered = target;
      hoveredDoc = doc;
      hoveredFrame = frameEl || null;
      const r = target.getBoundingClientRect();
      let left = r.left, top = r.top, width = r.width, height = r.height;
      if (frameEl) {
        const fr = frameEl.getBoundingClientRect();
        const sx = frameEl.clientWidth ? fr.width / frameEl.clientWidth : 1;
        const sy = frameEl.clientHeight ? fr.height / frameEl.clientHeight : 1;
        left = fr.left + r.left * sx;
        top = fr.top + r.top * sy;
        width = r.width * sx;
        height = r.height * sy;
      }
      box.style.display = 'block';
      box.style.left = `${left}px`;
      box.style.top = `${top}px`;
      box.style.width = `${width}px`;
      box.style.height = `${height}px`;
      tag.style.display = 'block';
      const slideTitle = document.getElementById('slideTitle')?.textContent || '';
      const rawLabel = elementLabel(target);
      tag.textContent = frameEl && slideTitle ? `${slideTitle} · ${rawLabel}` : rawLabel;
      tag.style.left = `${Math.max(8, Math.min(window.innerWidth - 260, left))}px`;
      tag.style.top = `${top > 34 ? top - 28 : top + height + 6}px`;
    }

    function onMove(e) {
      const target = document.elementFromPoint(e.clientX, e.clientY);
      if (!target || target === document.documentElement || target === document.body || isOwnUi(target) || target.tagName === 'IFRAME') {
        hovered = null;
        box.style.display = 'none';
        tag.style.display = 'none';
        return;
      }
      showPickOverlay(target, document, null);
    }

    function onFrameMove(frameEl, fdoc) {
      return (e) => {
        const target = fdoc.elementFromPoint(e.clientX, e.clientY);
        if (!target || target === fdoc.documentElement || target === fdoc.body) {
          hovered = null;
          box.style.display = 'none';
          tag.style.display = 'none';
          return;
        }
        showPickOverlay(target, fdoc, frameEl);
      };
    }

    async function handlePickTarget(target, frameEl, click) {
      if (!target) return;
      stopPickMode();

      const insideWorkspace = !frameEl && Boolean(target.closest && (target.closest('#m0-workspace') || target.closest('.m0-notif-modal')));
      const slideId = document.querySelector('.slide.active')?.dataset.id || '';
      const slideTitle = document.getElementById('slideTitle')?.textContent || '';
      const mod = insideWorkspace ? 'other' : detectSectionModule(target);
      const rawSelector = buildSelector(target);
      const selector = frameEl ? `slide:${slideId} >> ${rawSelector}` : rawSelector;
      const rawText = (target.closest('[aria-label]')?.getAttribute('aria-label') || target.getAttribute('title') || target.innerText || '').replace(/\s+/g, ' ').trim().slice(0, 140);
      const place=target.closest('.market-shell')?.dataset.location;
      const text = place ? `[${place}] ${rawText || elementLabel(target)}` : frameEl && slideTitle ? `[${slideTitle}] ${rawText || elementLabel(target)}` : rawText;
      const rect = target.getBoundingClientRect();

      let file = null;
      let previewUrl = null;
      try {
        if (click && target.closest('.market-canvas')) {
          const source = document.querySelector('.market-canvas canvas');
          const bounds = source.getBoundingClientRect();
          const shot = document.createElement('canvas');
          shot.width = source.width;
          shot.height = source.height;
          const ctx = shot.getContext('2d');
          await new Promise(resolve => {
            const sample = () => {
              ctx.drawImage(source,0,0);
              if (!ctx.getImageData(shot.width/2,shot.height/2,1,1).data.slice(0,3).some(Boolean) && performance.now()-start<1800) requestAnimationFrame(sample);
              else resolve();
            };
            const start = performance.now();
            requestAnimationFrame(sample);
          });
          ctx.beginPath();
          ctx.arc((click.clientX-bounds.left)*shot.width/bounds.width,(click.clientY-bounds.top)*shot.height/bounds.height,18*shot.width/bounds.width,0,Math.PI*2);
          ctx.strokeStyle='white';ctx.lineWidth=8;ctx.stroke();
          ctx.strokeStyle='#ed254e';ctx.lineWidth=5;ctx.stroke();
          const blob = await new Promise(done=>shot.toBlob(done,'image/jpeg',.92));
          file = new File([blob],'market.jpg',{type:blob.type});
        } else {
        if (!state.captureMod) {
          state.captureMod = await import('./capture.mjs');
        }
        const tool = state.captureMod.createComponentScreenshot({
          view: target.ownerDocument.defaultView,
          excludedSelector: insideWorkspace ? '[data-m0-pick-ignore]' : '[data-local-development-ui]',
        });
        try {
          file = await tool.captureComponentScreenshot(target);
        } catch {
          file = await tool.capturePageScreenshot(target);
        }
        }
        if (file) previewUrl = URL.createObjectURL(file);
      } catch {
        // 截图跳过时仍保留组件定位
      }

      if (state.notifOpen) closeNotifModal();

      const targetEntry = {
        id: `t_${Date.now().toString(36)}`,
        selector,
        tagName: target.tagName.toLowerCase(),
        text: text || (insideWorkspace ? '工单中心界面组件' : elementLabel(target)),
        role: target.getAttribute('role') || '',
        comment: '',
        screenshotId: null,
        screenshot: previewUrl ? { url: previewUrl, name: file?.name || 'screenshot.webp', image: true } : null,
        rect: {
          x: Math.round(rect.left),
          y: Math.round(rect.top),
          width: Math.round(rect.width),
          height: Math.round(rect.height),
        },
        _uploadPromise: null,
      };

      if (file) {
        targetEntry._uploadPromise = uploadFile(file)
          .then((uploaded) => {
            targetEntry.screenshotId = uploaded.id;
            targetEntry.screenshot = uploaded;
            if (previewUrl) URL.revokeObjectURL(previewUrl);
            return uploaded;
          })
          .catch(() => null);
      }

      state.draft.module = mod;
      state.draft.targets.push(targetEntry);
      state.returnToNotifAfterCreate = pickedFromNotif;
      state.returnToReportAfterCreate = !pickedFromWorkspace && !pickedFromNotif;
      state.returnScrollY = savedScrollY;
      await openWorkspace('create');
    }

    async function onClick(e) {
      if (isOwnUi(e.target)) return;
      e.preventDefault();
      e.stopPropagation();
      const target = (hoveredDoc === document && hovered) ? hovered : e.target;
      await handlePickTarget(target, null, e);
    }

    function onFrameClick(frameEl, fdoc) {
      return async (e) => {
        e.preventDefault();
        e.stopPropagation();
        const target = (hoveredDoc === fdoc && hovered) ? hovered : e.target;
        await handlePickTarget(target, frameEl);
      };
    }

    function onKey(e) {
      if (e.key === 'Escape') stopPickMode();
    }

    banner.querySelector('#m0-pick-cancel').addEventListener('click', () => stopPickMode());
    banner.querySelector('#m0-pick-skip').addEventListener('click', () => {
      stopPickMode();
      openWorkspace('create');
    });

    document.addEventListener('mousemove', onMove, true);
    document.addEventListener('click', onClick, true);
    document.addEventListener('keydown', onKey, true);

    const frameCleanups = [];
    document.querySelectorAll('iframe').forEach((frameEl) => {
      try {
        const fdoc = frameEl.contentDocument;
        if (!fdoc) return;
        const fm = onFrameMove(frameEl, fdoc);
        const fc = onFrameClick(frameEl, fdoc);
        fdoc.addEventListener('mousemove', fm, true);
        fdoc.addEventListener('click', fc, true);
        fdoc.addEventListener('keydown', onKey, true);
        frameCleanups.push(() => {
          try {
            fdoc.removeEventListener('mousemove', fm, true);
            fdoc.removeEventListener('click', fc, true);
            fdoc.removeEventListener('keydown', onKey, true);
          } catch (_) {}
        });
      } catch (_) {}
    });

    pickCleanup = () => {
      banner.remove();
      box.remove();
      tag.remove();
      document.removeEventListener('mousemove', onMove, true);
      document.removeEventListener('click', onClick, true);
      document.removeEventListener('keydown', onKey, true);
      frameCleanups.forEach((fn) => fn());
    };
  }

  async function locateTargetOnPage(target) {
    const hash=(state.detail?.issue?.pageUrl || '').match(/#([\w-]+(?:\/\d+)?)$/)?.[0];
    closeWorkspace(); closeNotifModal();
    if(hash && location.hash!==hash) location.hash=hash;
    const selector=target?.selector || '';
    function seek(doc,sel){
      try{
        const found=doc.querySelector(sel);
        if(found && found.getBoundingClientRect().width && getComputedStyle(found).visibility!=='hidden')return found;
        for(const f of doc.querySelectorAll('iframe')){if(f.contentDocument){const node=seek(f.contentDocument,sel);if(node)return node;}}
      }catch{}
      return null;
    }
    const frameSel=/^slide:([\w-]*) >> (.+)$/.exec(selector);
    for(let tries=0;tries<25;tries++){
      const scope=document.querySelector('.slide.active');
      const el=frameSel ? seek(scope || document,frameSel[2]):seek(document,selector);
      if(el){el.scrollIntoView({block:'center'});el.animate([{outline:'3px solid #f57924'},{outline:'3px solid #f57924'},{outline:'3px solid transparent'}],1800);return;}
      await new Promise(resolve=>setTimeout(resolve,180));
    }
    showToast('已回到集市，原组件可能已更改。');
  }

  /* ==================== 主双栏工单工作台 (/improve) ==================== */
  function ensureWorkspace() {
    if (workspaceEl) return workspaceEl;
    workspaceEl = document.createElement('section');
    workspaceEl.id = 'm0-workspace';
    workspaceEl.className = 'm0-workspace';
    workspaceEl.setAttribute('data-local-development-ui', '1');
    workspaceEl.hidden = true;
    document.body.appendChild(workspaceEl);
    return workspaceEl;
  }

  const WS_STATE_KEY = 'm0_ws_state_' + (location.pathname || '/');
  function saveWsState() {
    try {
      sessionStorage.setItem(WS_STATE_KEY, JSON.stringify({
        open: Boolean(state.workspaceOpen),
        number: state.selectedNumber || null,
        ts: Date.now()
      }));
    } catch (_) {}
  }
  window.addEventListener('beforeunload', saveWsState);
  window.addEventListener('pagehide', saveWsState);

  async function openWorkspace(mode = 'detail', issueNumber = null, highlightCommentId = null) {
    ensureWorkspace();
    state.workspaceOpen = true;
    state.mode = mode;
    if (highlightCommentId !== undefined) state.highlightCommentId = highlightCommentId;
    document.body.classList.add('m0-workspace-open');
    workspaceEl.hidden = false;
    updateSidebarBadges();

    if (issueNumber) {
      state.selectedNumber = issueNumber;
      saveWsState();
      await Promise.all([refreshIssues({ keepSelection: true }), loadIssueDetail(issueNumber)]);
    } else {
      saveWsState();
      await refreshIssues({ keepSelection: true });
    }
    saveWsState();
    renderWorkspace();
    if (highlightCommentId) {
      requestAnimationFrame(() => scrollToComment(highlightCommentId));
    }
  }

  function closeWorkspace() {
    closePortal();
    closeMentionMenu();
    state.workspaceOpen = false;
    state.threadRootId = null;
    state.followUpOpen = false;
    document.body.classList.remove('m0-workspace-open');
    if (workspaceEl) workspaceEl.hidden = true;
    updateSidebarBadges();
    saveWsState();
  }

  function scrollToComment(commentId) {
    const el = workspaceEl?.querySelector(`[data-comment-id="${CSS.escape(commentId)}"]`);
    if (el) el.scrollIntoView({ behavior: 'smooth', block: 'center' });
  }

  function buildCommentThreads(comments) {
    const byId = new Map(comments.map((c) => [c.id, c]));
    const repliesByRoot = new Map();
    const roots = [];
    for (const c of comments) {
      if (!c.replyToId || !byId.has(c.replyToId)) {
        roots.push(c);
      } else {
        let cur = c;
        const seen = new Set([c.id]);
        while (cur.replyToId && byId.has(cur.replyToId) && !seen.has(cur.replyToId)) {
          seen.add(cur.replyToId);
          cur = byId.get(cur.replyToId);
        }
        const arr = repliesByRoot.get(cur.id) || [];
        arr.push(c);
        repliesByRoot.set(cur.id, arr);
      }
    }
    return { roots, repliesByRoot, byId };
  }

  function formatActivityText(act) {
    const d = act.detail || {};
    const actorName = displayPersonName(act.actor);
    if (act.action === 'created') {
      return d.assignee
        ? `<b>${esc(actorName)}</b> 提交了议题并指派给 <b>${esc(displayPersonName(d.assignee))}</b>`
        : `<b>${esc(actorName)}</b> 提交了议题`;
    }
    if (act.action === 'claimed') return `<b>${esc(actorName)}</b> 认领了议题`;
    if (act.action === 'transferred' || act.action === 'assigned') {
      const to = Array.isArray(d.assignee) ? d.assignee[1] : d.assignee;
      const note = d.handoffNote ? `（${esc(d.handoffNote)}）` : '';
      return `<b>${esc(actorName)}</b> 将议题${act.action === 'transferred' ? '转接' : '指派'}给了 <b>${esc(to ? displayPersonName(to) : '待认领')}</b>${note}`;
    }
    if (act.action === 'unassigned') return `<b>${esc(actorName)}</b> 释放了认领`;
    if (d.stage && Array.isArray(d.stage)) {
      return `<b>${esc(actorName)}</b> 将阶段调整为「<b>${esc(STAGE_LABEL[d.stage[1]] || d.stage[1])}</b>」`;
    }
    if (d.status && Array.isArray(d.status)) {
      return `<b>${esc(actorName)}</b> ${d.status[1] === 'closed' ? '关闭了议题' : '重新打开了议题'}`;
    }
    if (d.urgency && Array.isArray(d.urgency)) {
      return `<b>${esc(actorName)}</b> 将紧急度设为 <b>${d.urgency[1] === 'urgent' ? '紧急' : '普通'}</b>`;
    }
    if (d.importance && Array.isArray(d.importance)) {
      return `<b>${esc(actorName)}</b> 将重要度设为 <b>${d.importance[1] === 'important' ? '重要' : '普通'}</b>`;
    }
    if (d.stakeholders) {
      return `<b>${esc(actorName)}</b> 更新了相关方`;
    }
    if (d.followUp) {
      return `<b>${esc(actorName)}</b> 更新了后续跟进安排`;
    }
    return `<b>${esc(actorName)}</b> 更新了议题属性`;
  }

  function renderWorkspace() {
    if (!workspaceEl || !state.workspaceOpen) return;
    closePortal();
    const prevListScroll = workspaceEl.querySelector('.m0-list-scroll')?.scrollTop || 0;
    workspaceEl.innerHTML = '';

    // 1. 顶栏
    const top = document.createElement('header');
    top.className = 'm0-ws-top';
    top.innerHTML = `
      <div class="m0-ws-top-left">
        <h1 class="m0-ws-title">工单中心</h1>
        <span class="m0-ws-sub">雪松镇 · 反馈与讨论</span>
      </div>
      <div class="m0-ws-top-right" id="m0-ws-top-right"></div>
    `;
    const topRight = top.querySelector('#m0-ws-top-right');

    const newBtn = document.createElement('button');
    newBtn.type = 'button';
    newBtn.className = 'm0-btn is-primary';
    newBtn.innerHTML = `${ICONS.plus}<span>新建议题</span>`;
    newBtn.addEventListener('click', () => {
      state.returnToReportAfterCreate = false;
      state.mode = 'create';
      renderWorkspace();
    });

    const pickBtn = document.createElement('button');
    pickBtn.type = 'button';
    pickBtn.className = 'm0-btn is-soft';
    pickBtn.innerHTML = `${ICONS.crosshair}<span>点选页面</span>`;
    pickBtn.addEventListener('click', () => startPickMode({ keepDraft: state.mode === 'create' }));

    const notifBtn = document.createElement('button');
    notifBtn.type = 'button';
    notifBtn.className = 'm0-btn is-borderless';
    notifBtn.innerHTML = `${ICONS.bell}<span>通知</span><span class="m0-dock-badge is-red ${state.notifUnreadCount === 0 ? 'is-zero' : ''}" id="m0-ws-notif-badge">${state.notifUnreadCount > 99 ? '99+' : state.notifUnreadCount}</span>`;
    notifBtn.addEventListener('click', () => openNotifModal());

    const guideWsBtn = document.createElement('button');
    guideWsBtn.type = 'button';
    guideWsBtn.className = 'm0-btn is-borderless';
    guideWsBtn.title = '重播使用指引';
    guideWsBtn.innerHTML = '<svg class="m0-ic" viewBox="0 0 16 16" fill="none" stroke="currentColor" stroke-width="1.5"><circle cx="8" cy="8" r="6"/><path d="M6.4 6.2a1.7 1.7 0 0 1 3.2.6c0 1.1-1.6 1.3-1.6 2.3"/><circle cx="8" cy="11.3" r=".7" fill="currentColor" stroke="none"/></svg><span>指引</span>';
    guideWsBtn.addEventListener('click', () => {
      closeWorkspace();
      showOnboarding(true);
    });

    const topSep = document.createElement('span');
    topSep.className = 'm0-ws-sep';
    topRight.append(newBtn, pickBtn, topSep, guideWsBtn, notifBtn);

    if (state.isLocalPreview) {
      const userOpts = state.people.map((p) => ({ value: p, label: p }));
      const switcher = makeSelectButton({
        options: userOpts,
        value: state.user.name,
        prefix: '身份：',
        searchable: true,
        onChange: async (nextUser) => {
          state.user.name = nextUser;
          localStorage.setItem(LOCAL_USER_KEY, nextUser);
          showToast(`已切换本地评审身份为「${nextUser}」`);
          await Promise.all([refreshIssues({ keepSelection: true }), refreshNotifications()]);
          renderWorkspace();
        },
      });
      switcher.setAttribute('data-testid', 'local-user-switcher');
      topRight.appendChild(switcher);
    } else {
      const uPill = document.createElement('span');
      uPill.className = 'm0-user-pill';
      uPill.innerHTML = `<span class="m0-dock-user-dot"></span><span>${esc(state.user.name)}</span>`;
      topRight.appendChild(uPill);
    }

    const backBtn = document.createElement('button');
    backBtn.type = 'button';
    backBtn.className = 'm0-btn is-borderless';
    backBtn.innerHTML = `${ICONS.back}<span>返回集市</span>`;
    backBtn.addEventListener('click', () => closeWorkspace());
    topRight.appendChild(backBtn);

    workspaceEl.appendChild(top);

    // 2. 双栏容器
    const board = document.createElement('div');
    board.className = 'm0-board';
    board.append(buildListPane(), buildRightPane());
    workspaceEl.appendChild(board);
    const nextListScroll = workspaceEl.querySelector('.m0-list-scroll');
    if (nextListScroll && prevListScroll > 0) {
      nextListScroll.scrollTop = prevListScroll;
    }
  }

  function buildListPane() {
    const pane = document.createElement('aside');
    pane.className = 'm0-list-pane';

    const topBox = document.createElement('div');
    topBox.className = 'm0-list-top';

    // 5 阶段分段控件
    const stageWrap = document.createElement('div');
    stageWrap.className = 'm0-stage-tabs';
    STAGES.forEach((st) => {
      const b = document.createElement('button');
      b.type = 'button';
      b.className = 'm0-stage-tab' + (state.stage === st.key ? ' is-active' : '');
      const cnt = state.counts[st.key] ?? 0;
      b.innerHTML = `<span>${st.label}</span><b>${cnt}</b>`;
      b.addEventListener('click', async () => {
        state.stage = st.key;
        await refreshIssues({ keepSelection: true });
      });
      stageWrap.appendChild(b);
    });
    topBox.appendChild(stageWrap);

    // 搜索 + 刷新
    const searchRow = document.createElement('div');
    searchRow.className = 'm0-search-row';
    const searchWrap = document.createElement('div');
    searchWrap.className = 'm0-search-wrap';
    searchWrap.innerHTML = ICONS.search;
    const searchInput = document.createElement('input');
    searchInput.type = 'text';
    searchInput.className = 'm0-input';
    searchInput.placeholder = '搜标题、编号或人名…';
    searchInput.value = state.q;
    let searchTimer = null;
    searchInput.addEventListener('input', () => {
      state.q = searchInput.value;
      clearTimeout(searchTimer);
      searchTimer = setTimeout(() => refreshIssues({ keepSelection: true }), 180);
    });
    searchWrap.appendChild(searchInput);
    if (state.q) {
      const clr = document.createElement('button');
      clr.type = 'button';
      clr.className = 'm0-search-clear';
      clr.textContent = '×';
      clr.addEventListener('click', () => {
        state.q = '';
        refreshIssues({ keepSelection: true });
      });
      searchWrap.appendChild(clr);
    }

    const refBtn = document.createElement('button');
    refBtn.type = 'button';
    refBtn.className = 'm0-btn';
    refBtn.style.padding = '0 8px';
    refBtn.title = '刷新列表';
    refBtn.innerHTML = ICONS.refresh;
    refBtn.addEventListener('click', () => {
      refreshIssues({ keepSelection: true });
      refreshNotifications();
    });

    searchRow.append(searchWrap, refBtn);
    topBox.appendChild(searchRow);
    pane.appendChild(topBox);

    // 个人视图（分段胶囊）& 单行无边框筛选条
    const filterStrip = document.createElement('div');
    filterStrip.className = 'm0-filter-strip';

    const scopeRow = document.createElement('div');
    scopeRow.className = 'm0-scope-row';
    [
      { key: '', label: '全部' },
      { key: 'assigned', label: '我认领' },
      { key: 'created', label: '我提出' },
      { key: 'watching', label: '我关注' },
    ].forEach((sc) => {
      const b = document.createElement('button');
      b.type = 'button';
      b.className = 'm0-scope-pill' + (state.scope === sc.key ? ' is-active' : '');
      b.textContent = sc.label;
      b.addEventListener('click', () => {
        state.scope = sc.key;
        refreshIssues({ keepSelection: true });
      });
      scopeRow.appendChild(b);
    });
    filterStrip.appendChild(scopeRow);

    const qfRow = document.createElement('div');
    qfRow.className = 'm0-quick-filters';
    const makeFlatFilter = (opts) => {
      const btn = makeSelectButton(opts);
      btn.classList.add('is-flat');
      const txtEl = btn.querySelector('.m0-select-label');
      if (txtEl && !opts.value) txtEl.textContent = opts.placeholder;
      return btn;
    };
    qfRow.appendChild(
      makeFlatFilter({
        options: [{ value: '', label: '全部紧急度' }, ...URGENCIES],
        value: state.urgency,
        placeholder: '紧急',
        compact: true,
        activeFilter: Boolean(state.urgency),
        onChange: (v) => {
          state.urgency = v;
          refreshIssues({ keepSelection: true });
        },
      })
    );
    qfRow.appendChild(
      makeFlatFilter({
        options: [{ value: '', label: '全部重要度' }, ...IMPORTANCES],
        value: state.importance,
        placeholder: '重要',
        compact: true,
        activeFilter: Boolean(state.importance),
        onChange: (v) => {
          state.importance = v;
          refreshIssues({ keepSelection: true });
        },
      })
    );
    qfRow.appendChild(
      makeFlatFilter({
        options: [{ value: '', label: '全部类型' }, ...CATEGORIES],
        value: state.category,
        placeholder: '类型',
        compact: true,
        activeFilter: Boolean(state.category),
        onChange: (v) => {
          state.category = v;
          refreshIssues({ keepSelection: true });
        },
      })
    );
    qfRow.appendChild(
      makeFlatFilter({
        options: [
          { value: '', label: '全部认领人' },
          { value: '__unassigned__', label: '待认领' },
          ...state.people.map((p) => ({ value: p, label: p })),
        ],
        value: state.assignee,
        placeholder: '认领人',
        compact: true,
        searchable: true,
        activeFilter: Boolean(state.assignee),
        onChange: (v) => {
          state.assignee = v;
          refreshIssues({ keepSelection: true });
        },
      })
    );
    if (state.urgency || state.importance || state.category || state.assignee || state.scope || state.q) {
      const reset = document.createElement('button');
      reset.type = 'button';
      reset.className = 'm0-qf-reset';
      reset.textContent = '重置';
      reset.addEventListener('click', () => {
        state.urgency = '';
        state.importance = '';
        state.category = '';
        state.assignee = '';
        state.scope = '';
        state.q = '';
        refreshIssues({ keepSelection: true });
      });
      qfRow.appendChild(reset);
    }
    filterStrip.appendChild(qfRow);
    pane.appendChild(filterStrip);

    // 列表内容
    const scroll = document.createElement('div');
    scroll.className = 'm0-list-scroll';
    if (!state.issues.length) {
      scroll.innerHTML = `
        <div class="m0-empty">
          <strong>当前筛选下暂无议题</strong>
          <p>点击右上角「提意见」点选页面卡片截图，或点击右上角「新建议题」发起一条协作工单。</p>
        </div>
      `;
    } else {
      const ul = document.createElement('ul');
      ul.className = 'm0-issue-ul';
      state.issues.forEach((item) => {
        const li = document.createElement('li');
        li.className = 'm0-issue-li';
        const btn = document.createElement('button');
        btn.type = 'button';
        btn.className = 'm0-issue-row' + (state.mode === 'detail' && state.selectedNumber === item.number ? ' is-active' : '');
        const tags = [];
        if (item.urgency === 'urgent') tags.push('<span class="m0-tag is-urgent">紧急</span>');
        if (item.importance === 'important') tags.push('<span class="m0-tag is-important">重要</span>');
        if (item.module && item.module !== 'other') tags.push(`<span class="m0-tag">${esc(modShort(item.module))}</span>`);
        if (item.category) tags.push(`<span class="m0-tag">${esc(catLabel(item.category))}</span>`);
        btn.innerHTML = `
          <div class="m0-issue-main">
            <div class="m0-issue-subject">
              ${item.unreadCount > 0 ? '<span class="m0-unread-dot" title="有未读动态"></span>' : ''}
              ${stageIconSvg(item.stage)}
              <span class="m0-issue-title">${esc(item.title)}</span>
            </div>
            ${tags.length ? `<div class="m0-issue-tags">${tags.join('')}</div>` : ''}
            <div class="m0-issue-byline">#${item.number} · ${esc(item.author)} 提交 · ${esc(formatRelTime(item.updatedAt))}</div>
          </div>
          <div class="m0-issue-side">
            <span class="m0-owner-chip ${item.assignee ? '' : 'is-empty'}">${esc(item.assignee || '待认领')}</span>
            <span class="m0-count-chip">${ICONS.chat}<span>${item.commentCount || 0}</span></span>
          </div>
        `;
        btn.addEventListener('click', async () => {
          state.mode = 'detail';
          state.editingIssue = false;
          state.replyTo = null;
          state.threadRootId = null;
          state.followUpOpen = false;
          state.highlightCommentId = null;
          await loadIssueDetail(item.number);
          if (item.unreadCount > 0) {
            await api('/api/v1/notifications/read', { method: 'POST', json: { issueNumber: item.number } });
            await refreshNotifications();
            item.unreadCount = 0;
          }
          renderWorkspace();
        });
        li.appendChild(btn);
        ul.appendChild(li);
      });
      scroll.appendChild(ul);
    }
    pane.appendChild(scroll);
    return pane;
  }

  function buildRightPane() {
    const pane = document.createElement('section');
    pane.className = 'm0-detail-pane';
    if (state.mode === 'create') {
      pane.appendChild(buildCreatePane());
      return pane;
    }
    if (!state.detail?.issue) {
      pane.innerHTML = `
        <div class="m0-empty" style="margin:auto;">
          <strong>选择左侧一条议题查看协作详情</strong>
          <p>也可以点击右上角「新建议题」或「点选页面」，直接截图标注页面任意图表与数据。</p>
        </div>
      `;
      const cta = document.createElement('button');
      cta.type = 'button';
      cta.className = 'm0-btn is-primary';
      cta.innerHTML = `${ICONS.plus}<span>新建议题</span>`;
      cta.addEventListener('click', () => {
        state.mode = 'create';
        renderWorkspace();
      });
      pane.querySelector('.m0-empty').appendChild(cta);
      return pane;
    }
    populateDetailPane(pane);
    return pane;
  }

  /* ==================== 右栏：新建议题表单 (无标题框 · 顶栏直达提交 · ⌘/Ctrl+Enter 提交) ==================== */
  function buildCreatePane() {
    const wrap = document.createElement('div');
    wrap.style.cssText = 'display:flex;flex-direction:column;flex:1;min-height:0;';

    const isMac = /Mac|iPhone|iPad/i.test(navigator.platform || navigator.userAgent || '');
    const submitShortcut = isMac ? '⌘⏎' : 'Ctrl+⏎';

    let submitting = false;
    async function submitCreate() {
      if (submitting) return;
      if (!(await ensureNamedUser())) return;
      if (!state.draft.description.trim() && !state.draft.targets.length && !state.draft.attachments.length) {
        showToast('请填写问题描述，或先点选组件 / 上传截图', true);
        return;
      }
      submitting = true;
      topSubmitBtn.disabled = true;
      try {
        // 若后台 WebP 截图仍在上传中，提交前等待其完成（通常用户打字期间已上传完毕）
        await Promise.all(
          state.draft.targets.map((t) => (t._uploadPromise ? t._uploadPromise : Promise.resolve()))
        );
        let stage = 'unclaimed';
        let assignee = '';
        if (state.draft.processMode === 'self') {
          stage = 'repairing';
          assignee = state.user.name;
        } else if (state.draft.processMode === 'assign') {
          stage = 'repairing';
          assignee = state.draft.assignee || state.user.name;
        } else if (state.draft.processMode === 'planned') {
          stage = 'planned';
          assignee = '';
        }
        const created = await api('/api/v1/improvement-issues', {
          method: 'POST',
          json: {
            title: '',
            description: state.draft.description.trim(),
            module: state.draft.module,
            category: state.draft.category,
            urgency: state.draft.urgency,
            importance: state.draft.importance,
            stage,
            assignee,
            targets: state.draft.targets.map((t) => ({
              id: t.id,
              selector: t.selector,
              tagName: t.tagName,
              text: t.text,
              role: t.role,
              comment: t.comment,
              screenshotId: t.screenshotId || null,
              rect: t.rect || null,
            })),
            attachmentIds: state.draft.attachments.map((a) => a.id),
            pageUrl: window.location.pathname + window.location.hash,
          },
        });
        if (state.rememberProcessMode) {
          localStorage.setItem('m0_default_process_mode', state.draft.processMode);
          localStorage.setItem('m0_default_assignee', state.draft.processMode === 'assign' ? (state.draft.assignee || '') : '');
        }
        state.draft = {
          title: '',
          description: '',
          module: 'overview',
          category: 'suggestion',
          urgency: 'normal',
          importance: 'normal',
          processMode: state.rememberProcessMode ? state.draft.processMode : 'unclaimed',
          assignee: state.rememberProcessMode && state.draft.processMode === 'assign' ? state.draft.assignee : '',
          targets: [],
          attachments: [],
        };
        state.stage = 'all';
        state.mode = 'detail';
        state.detail = created;
        state.selectedNumber = created.issue.number;
        const shouldReturnReport = state.returnToReportAfterCreate;
        const shouldReturnNotif = state.returnToNotifAfterCreate;
        const savedY = state.returnScrollY || 0;
        state.returnToReportAfterCreate = false;
        state.returnToNotifAfterCreate = false;

        if (shouldReturnNotif) {
          closeWorkspace();
          await openNotifModal();
          showToast(`已提交工单 #${created.issue.number}，已返回通知中心`);
        } else if (shouldReturnReport) {
          closeWorkspace();
          requestAnimationFrame(() => window.scrollTo({ top: savedY, behavior: 'instant' }));
          showToast(`已提交工单 #${created.issue.number}，可在右上角「工单中心」查看`);
        } else {
          showToast(`已创建议题 #${created.issue.number}`);
        }
        await Promise.all([refreshIssues({ keepSelection: true }), refreshNotifications()]);
        // 若后端接入了 LiteLLM (gpt-6-luna)，2.5 秒后静默刷新同步 AI 提炼后的标题
        setTimeout(() => {
          if (state.workspaceOpen) refreshIssues({ keepSelection: true }).catch(() => {});
        }, 2500);
      } catch (err) {
        showToast(err.message, true);
        submitting = false;
        topSubmitBtn.disabled = false;
      }
    }

    // 固定顶栏：免翻到底部，直接点提交或按 Cmd/Ctrl+Enter
    const stickyHead = document.createElement('div');
    stickyHead.className = 'm0-detail-header';
    stickyHead.style.cssText = 'flex-direction:row;align-items:center;justify-content:space-between;padding:12px 22px;';
    stickyHead.innerHTML = '<div style="display:flex;align-items:center;gap:10px;"><h2 style="margin:0;font-size:16px;font-weight:700;">新建议题</h2><span style="font-size:11.5px;color:#6b7688;">标题将按内容自动生成</span></div>';
    const headActions = document.createElement('div');
    headActions.style.cssText = 'display:flex;align-items:center;gap:8px;';

    const pickMoreTop = document.createElement('button');
    pickMoreTop.type = 'button';
    pickMoreTop.className = 'm0-btn is-soft';
    pickMoreTop.innerHTML = `${ICONS.crosshair}<span>点选页面组件</span>`;
    pickMoreTop.addEventListener('click', () => startPickMode({ keepDraft: true }));

    const cancelTop = document.createElement('button');
    cancelTop.type = 'button';
    cancelTop.className = 'm0-btn';
    cancelTop.textContent = '取消';
    cancelTop.addEventListener('click', () => {
      if (state.returnToNotifAfterCreate) {
        state.returnToNotifAfterCreate = false;
        closeWorkspace();
        openNotifModal();
      } else if (state.returnToReportAfterCreate) {
        const savedY = state.returnScrollY || 0;
        state.returnToReportAfterCreate = false;
        closeWorkspace();
        requestAnimationFrame(() => window.scrollTo({ top: savedY, behavior: 'instant' }));
      } else {
        state.mode = 'detail';
        renderWorkspace();
      }
    });

    const topSubmitBtn = document.createElement('button');
    topSubmitBtn.type = 'button';
    topSubmitBtn.className = 'm0-btn is-primary';
    topSubmitBtn.innerHTML = `<span>提交议题</span><span style="opacity:.82;font-size:11px;margin-left:2px;">${submitShortcut}</span>`;
    topSubmitBtn.addEventListener('click', submitCreate);

    headActions.append(pickMoreTop, cancelTop, topSubmitBtn);
    stickyHead.appendChild(headActions);
    wrap.appendChild(stickyHead);

    const scroll = document.createElement('div');
    scroll.className = 'm0-create-scroll';
    const card = document.createElement('div');
    card.className = 'm0-create-card';
    const grid = document.createElement('div');
    grid.className = 'm0-create-grid';
    const colMain = document.createElement('div');
    colMain.className = 'm0-create-col-main';
    const colSide = document.createElement('div');
    colSide.className = 'm0-create-col-side';
    grid.append(colMain, colSide);
    card.appendChild(grid);

    // 详细描述 (首屏聚焦，支持 @提及、粘贴截图、Cmd/Ctrl+Enter 直接提交)
    const descField = document.createElement('div');
    descField.className = 'm0-field';
    descField.innerHTML = `<label>问题描述与建议 <small>支持 Markdown / SVG / HTML · @提及同事 · Cmd+V 贴截图 · ${submitShortcut} 直接提交</small></label><div class="m0-feishu-warn"><strong>⚠️ 权限提醒：</strong>如果贴了外部文档链接，请确保已给 <strong>项目负责人</strong> 开通查看权限，否则后台无法查阅参考。</div>`;
    const descInput = document.createElement('textarea');
    descInput.id = 'm0-create-desc';
    descInput.className = 'm0-textarea';
    descInput.placeholder = '直接写下问题、数据差异或修改建议（例如：请复核当前页的指标口径），按 ' + submitShortcut + ' 即可提交';
    descInput.value = state.draft.description;
    descInput.addEventListener('input', () => {
      state.draft.description = descInput.value;
    });
    attachMentionAutocomplete(descInput);
    descInput.addEventListener('paste', async (e) => {
      const files = Array.from(e.clipboardData?.files || []).filter((f) => f.type.startsWith('image/'));
      if (!files.length) return;
      e.preventDefault();
      for (const f of files) {
        try {
          const uploaded = await uploadFile(f);
          state.draft.attachments.push(uploaded);
        } catch (err) {
          showToast(err.message, true);
        }
      }
      renderWorkspace();
    });
    descField.appendChild(descInput);
    colMain.appendChild(descField);

    // 表单内任意位置 Cmd+Enter / Ctrl+Enter 直接提交
    wrap.addEventListener('keydown', (e) => {
      if ((e.metaKey || e.ctrlKey) && e.key === 'Enter' && !e.isComposing) {
        e.preventDefault();
        submitCreate();
      }
    });
    setTimeout(() => descInput.focus(), 0);

    // 点选页面组件列表
    if (state.draft.targets.length) {
      const tField = document.createElement('div');
      tField.className = 'm0-field';
      tField.innerHTML = `<label>已点选页面组件 (${state.draft.targets.length})</label>`;
      const tGrid = document.createElement('div');
      tGrid.className = 'm0-targets-grid';
      state.draft.targets.forEach((t, idx) => {
        const tc = document.createElement('div');
        tc.className = 'm0-target-card';
        const th = document.createElement('div');
        th.className = 'm0-target-head';
        th.innerHTML = `<span class="m0-target-label">#${idx + 1} ${esc(t.text || t.selector)}</span>`;
        const delBtn = document.createElement('button');
        delBtn.type = 'button';
        delBtn.className = 'm0-btn is-sm is-danger';
        delBtn.textContent = '移除';
        delBtn.addEventListener('click', () => {
          state.draft.targets.splice(idx, 1);
          renderWorkspace();
        });
        th.appendChild(delBtn);
        tc.appendChild(th);
        if (t.screenshot?.url) {
          const img = document.createElement('img');
          img.className = 'm0-target-shot';
          img.src = t.screenshot.url;
          img.alt = '组件红框截图';
          img.addEventListener('click', () => openLightbox(t.screenshot.url));
          tc.appendChild(img);
        }
        const noteInput = document.createElement('input');
        noteInput.className = 'm0-input';
        noteInput.placeholder = '可补充针对该组件的具体说明（选填）';
        noteInput.value = t.comment || '';
        noteInput.addEventListener('input', () => {
          t.comment = noteInput.value;
        });
        tc.appendChild(noteInput);
        tGrid.appendChild(tc);
      });
      tField.appendChild(tGrid);
      colMain.appendChild(tField);
    }

    // 截图与附件区
    const attField = document.createElement('div');
    attField.className = 'm0-field';
    attField.innerHTML = '<label>截图和附件 <small>支持 PNG / JPG / WebP / GIF / PDF，最多 10 个</small></label>';
    const dz = document.createElement('div');
    dz.className = 'm0-dropzone';
    dz.innerHTML = '<span style="font-size:12.5px;color:#4a5668;">点击选择文件、拖拽上传，或在描述框中直接粘贴截图</span>';
    const fileInput = document.createElement('input');
    fileInput.type = 'file';
    fileInput.multiple = true;
    fileInput.accept = 'image/png,image/jpeg,image/webp,image/gif,.pdf';
    fileInput.hidden = true;
    dz.appendChild(fileInput);
    dz.addEventListener('click', () => fileInput.click());
    dz.addEventListener('dragover', (e) => {
      e.preventDefault();
      dz.classList.add('is-over');
    });
    dz.addEventListener('dragleave', () => dz.classList.remove('is-over'));
    dz.addEventListener('drop', async (e) => {
      e.preventDefault();
      dz.classList.remove('is-over');
      await handleDraftFiles(e.dataTransfer?.files);
    });
    fileInput.addEventListener('change', () => handleDraftFiles(fileInput.files));
    async function handleDraftFiles(fileList) {
      for (const f of Array.from(fileList || [])) {
        if (state.draft.attachments.length >= 10) break;
        try {
          const uploaded = await uploadFile(f);
          state.draft.attachments.push(uploaded);
        } catch (err) {
          showToast(err.message, true);
        }
      }
      renderWorkspace();
    }
    attField.appendChild(dz);
    if (state.draft.attachments.length) {
      const pWrap = document.createElement('div');
      pWrap.className = 'm0-composer-pending';
      pWrap.style.padding = '4px 0 0';
      state.draft.attachments.forEach((a, idx) => {
        const chip = document.createElement('span');
        chip.className = 'm0-pending-chip';
        chip.innerHTML = `${a.image ? `<img src="${esc(a.url)}" alt="">` : ''}<span>${esc(a.name)}</span>`;
        const rm = document.createElement('button');
        rm.type = 'button';
        rm.textContent = '×';
        rm.addEventListener('click', () => {
          state.draft.attachments.splice(idx, 1);
          renderWorkspace();
        });
        chip.appendChild(rm);
        pWrap.appendChild(chip);
      });
      attField.appendChild(pWrap);
    }
    colSide.appendChild(attField);

    // 4 项元数据自定义下拉框（右栏 2×2 网格）
    const metaGrid = document.createElement('div');
    metaGrid.className = 'm0-meta-grid';
    [
      { label: '所属模块', opts: MODULES, key: 'module' },
      { label: '议题类型', opts: CATEGORIES, key: 'category' },
      { label: '紧急程度', opts: URGENCIES, key: 'urgency' },
      { label: '重要程度', opts: IMPORTANCES, key: 'importance' },
    ].forEach((cfg) => {
      const f = document.createElement('div');
      f.className = 'm0-field';
      f.innerHTML = `<label>${cfg.label}</label>`;
      f.appendChild(
        makeSelectButton({
          options: cfg.opts,
          value: state.draft[cfg.key],
          full: true,
          onChange: (v) => {
            state.draft[cfg.key] = v;
            renderWorkspace();
          },
        })
      );
      metaGrid.appendChild(f);
    });
    colSide.appendChild(metaGrid);

    // 处理方式 (对标 M0: 待认领 / 我来认领 / 指定认领人 / 未来计划 + 记住为默认)
    const procField = document.createElement('div');
    procField.className = 'm0-field';
    const procLabelRow = document.createElement('div');
    procLabelRow.style.cssText = 'display:flex;align-items:center;justify-content:space-between;gap:10px;flex-wrap:wrap;';
    procLabelRow.innerHTML = '<label style="margin:0;">处理方式</label>';
    const remLabel = document.createElement('label');
    remLabel.style.cssText = 'display:inline-flex;align-items:center;gap:5px;font-size:11.5px;font-weight:500;color:#4a5668;cursor:pointer;margin:0;';
    const remChk = document.createElement('input');
    remChk.type = 'checkbox';
    remChk.checked = state.rememberProcessMode;
    remChk.addEventListener('change', () => {
      state.rememberProcessMode = remChk.checked;
      if (state.rememberProcessMode) {
        localStorage.setItem('m0_default_process_mode', state.draft.processMode);
        localStorage.setItem('m0_default_assignee', state.draft.processMode === 'assign' ? (state.draft.assignee || '') : '');
        showToast('已记住当前处理方式，下次新建自动沿用');
      } else {
        localStorage.removeItem('m0_default_process_mode');
        localStorage.removeItem('m0_default_assignee');
        showToast('已取消记住默认处理方式');
      }
    });
    remLabel.append(remChk, document.createTextNode('记住为下次默认'));
    procLabelRow.appendChild(remLabel);
    procField.appendChild(procLabelRow);

    const rg = document.createElement('div');
    rg.className = 'm0-radio-group';
    [
      { key: 'unclaimed', label: '待认领' },
      { key: 'self', label: `我来认领（${state.user.name}）` },
      { key: 'assign', label: '指定认领人' },
      { key: 'planned', label: '纳入未来计划' },
    ].forEach((pm) => {
      const b = document.createElement('button');
      b.type = 'button';
      b.className = 'm0-radio-pill' + (state.draft.processMode === pm.key ? ' is-active' : '');
      b.textContent = pm.label;
      b.addEventListener('click', () => {
        state.draft.processMode = pm.key;
        if (pm.key === 'assign' && !state.draft.assignee) {
          state.draft.assignee = state.people.find((p) => p !== state.user.name) || state.user.name;
        }
        if (state.rememberProcessMode) {
          localStorage.setItem('m0_default_process_mode', state.draft.processMode);
          localStorage.setItem('m0_default_assignee', state.draft.processMode === 'assign' ? (state.draft.assignee || '') : '');
        }
        renderWorkspace();
      });
      rg.appendChild(b);
    });
    procField.appendChild(rg);

    if (state.draft.processMode === 'assign') {
      const pickWrap = document.createElement('div');
      pickWrap.style.cssText = 'max-width:260px;margin-top:4px;';
      pickWrap.appendChild(
        makeSelectButton({
          options: state.people.map((p) => ({ value: p, label: p })),
          value: state.draft.assignee,
          placeholder: '选择认领人',
          full: true,
          searchable: true,
          onChange: (v) => {
            state.draft.assignee = v;
            if (state.rememberProcessMode) {
              localStorage.setItem('m0_default_assignee', v || '');
            }
            renderWorkspace();
          },
        })
      );
      procField.appendChild(pickWrap);
    }
    colSide.appendChild(procField);

    scroll.appendChild(card);
    wrap.appendChild(scroll);
    return wrap;
  }

  /* ==================== 右栏：议题详情 + 连续对话 + 抽屉 ==================== */
  function populateDetailPane(pane) {
    const detail = state.detail;
    const iss = detail.issue;
    const comments = detail.comments || [];
    const activities = detail.activities || [];

    // 1. 头部区
    const header = document.createElement('div');
    header.className = 'm0-detail-header';

    const titleRow = document.createElement('div');
    titleRow.className = 'm0-detail-title-row';

    if (state.editingIssue) {
      const editBox = document.createElement('div');
      editBox.style.cssText = 'flex:1;display:flex;flex-direction:column;gap:8px;';
      const tIn = document.createElement('input');
      tIn.className = 'm0-input';
      tIn.value = iss.title;
      const dIn = document.createElement('textarea');
      dIn.className = 'm0-textarea';
      dIn.style.minHeight = '80px';
      dIn.value = iss.description;
      const btns = document.createElement('div');
      btns.style.cssText = 'display:flex;gap:6px;justify-content:flex-end;';
      const cancelB = document.createElement('button');
      cancelB.type = 'button';
      cancelB.className = 'm0-btn is-sm';
      cancelB.textContent = '取消';
      cancelB.addEventListener('click', () => {
        state.editingIssue = false;
        renderWorkspace();
      });
      const saveB = document.createElement('button');
      saveB.type = 'button';
      saveB.className = 'm0-btn is-sm is-primary';
      saveB.textContent = '保存修改';
      saveB.addEventListener('click', async () => {
        try {
          state.detail = await api(`/api/v1/improvement-issues/${iss.number}`, {
            method: 'PATCH',
            json: { title: tIn.value.trim(), description: dIn.value.trim() },
          });
          state.editingIssue = false;
          showToast('议题内容已更新');
          await refreshIssues({ keepSelection: true });
        } catch (err) {
          showToast(err.message, true);
        }
      });
      btns.append(cancelB, saveB);
      editBox.append(tIn, dIn, btns);
      titleRow.appendChild(editBox);
    } else {
      const heading = document.createElement('div');
      heading.className = 'm0-detail-heading';
      const h2 = document.createElement('h2');
      const stTag = document.createElement('span');
      stTag.className = `m0-tag is-stage-${iss.stage}`;
      stTag.textContent = STAGE_LABEL[iss.stage] || iss.stage;
      h2.appendChild(stTag);

      if (state.editingTitle) {
        const inlineWrap = document.createElement('span');
        inlineWrap.style.cssText = 'display:inline-flex;align-items:center;gap:6px;flex:1;min-width:220px;';
        const titleIn = document.createElement('input');
        titleIn.type = 'text';
        titleIn.className = 'm0-input';
        titleIn.style.cssText = 'height:28px;font-size:15px;font-weight:700;flex:1;';
        titleIn.value = iss.title;
        const saveTitle = async () => {
          const val = titleIn.value.trim();
          if (!val) return;
          if (val === iss.title) {
            state.editingTitle = false;
            renderWorkspace();
            return;
          }
          try {
            state.detail = await api(`/api/v1/improvement-issues/${iss.number}`, {
              method: 'PATCH',
              json: { title: val },
            });
            state.editingTitle = false;
            showToast('标题已修改');
            await refreshIssues({ keepSelection: true });
          } catch (err) {
            showToast(err.message, true);
          }
        };
        const okT = document.createElement('button');
        okT.type = 'button';
        okT.className = 'm0-btn is-sm is-primary';
        okT.textContent = '保存';
        okT.addEventListener('click', saveTitle);
        const cancelT = document.createElement('button');
        cancelT.type = 'button';
        cancelT.className = 'm0-btn is-sm';
        cancelT.textContent = '取消';
        cancelT.addEventListener('click', () => {
          state.editingTitle = false;
          renderWorkspace();
        });
        titleIn.addEventListener('keydown', (e) => {
          if (e.key === 'Enter' && !e.isComposing) {
            e.preventDefault();
            saveTitle();
          } else if (e.key === 'Escape') {
            state.editingTitle = false;
            renderWorkspace();
          }
        });
        inlineWrap.append(titleIn, okT, cancelT);
        h2.appendChild(inlineWrap);
        setTimeout(() => {
          titleIn.focus();
          titleIn.select();
        }, 0);
      } else {
        const titleBtn = document.createElement('button');
        titleBtn.type = 'button';
        titleBtn.className = 'm0-title-editable';
        titleBtn.title = '点击修改工单标题';
        titleBtn.innerHTML = `<span>${esc(iss.title)}</span><span class="m0-title-edit-hint">${ICONS.edit}</span>`;
        titleBtn.addEventListener('click', () => {
          state.editingTitle = true;
          renderWorkspace();
        });
        h2.appendChild(titleBtn);
      }

      const sub = document.createElement('div');
      sub.className = 'm0-detail-sub';
      sub.innerHTML = `
        <span>#${iss.number}</span>
        <span>·</span>
        <span><b>${esc(iss.author)}</b> 提交于 ${esc(formatRelTime(iss.createdAt))}</span>
        <span>·</span>
        <span>认领人：<b>${esc(iss.assignee || '待认领')}</b></span>
      `;
      heading.append(h2, sub);
      titleRow.appendChild(heading);
    }
    header.appendChild(titleRow);

    // 元数据可内联修改芯片 + 操作栏
    const ctrlRow = document.createElement('div');
    ctrlRow.className = 'm0-detail-controls';

    const metaChips = document.createElement('div');
    metaChips.className = 'm0-meta-chips';
    const patchField = async (patch, msg) => {
      try {
        state.detail = await api(`/api/v1/improvement-issues/${iss.number}`, { method: 'PATCH', json: patch });
        if (msg) showToast(msg);
        await Promise.all([refreshIssues({ keepSelection: true }), refreshNotifications()]);
      } catch (err) {
        showToast(err.message, true);
      }
    };
    metaChips.appendChild(
      makeSelectButton({
        options: MODULES,
        value: iss.module,
        compact: true,
        onChange: (v) => patchField({ module: v }, '已更新模块'),
      })
    );
    metaChips.appendChild(
      makeSelectButton({
        options: CATEGORIES,
        value: iss.category,
        compact: true,
        onChange: (v) => patchField({ category: v }, '已更新议题类型'),
      })
    );
    metaChips.appendChild(
      makeSelectButton({
        options: URGENCIES,
        value: iss.urgency,
        prefix: '紧急度：',
        compact: true,
        activeFilter: iss.urgency === 'urgent',
        onChange: (v) => patchField({ urgency: v }, '已更新紧急程度'),
      })
    );
    metaChips.appendChild(
      makeSelectButton({
        options: IMPORTANCES,
        value: iss.importance || 'normal',
        prefix: '重要度：',
        compact: true,
        activeFilter: iss.importance === 'important',
        onChange: (v) => patchField({ importance: v }, '已更新重要程度'),
      })
    );
    ctrlRow.appendChild(metaChips);

    // M0 操作按钮条: 关注 | 后续跟进 | 指派/转接 | 接单 | 关闭/重开 | 编辑 | 删除
    const actBar = document.createElement('div');
    actBar.className = 'm0-action-bar';

    const watchBtn = document.createElement('button');
    watchBtn.type = 'button';
    watchBtn.className = 'm0-btn is-sm' + (iss.isWatching ? ' is-active' : '');
    watchBtn.innerHTML = `${iss.isWatching ? ICONS.starFill : ICONS.star}<span>${iss.isWatching ? '已关注' : '关注'}</span>`;
    watchBtn.addEventListener('click', async () => {
      try {
        state.detail = await api(`/api/v1/improvement-issues/${iss.number}/watch`, {
          method: 'POST',
          json: { following: !iss.isWatching },
        });
        showToast(state.detail.issue.isWatching ? '已关注，后续动态将通知你' : '已取消关注');
        await refreshIssues({ keepSelection: true });
      } catch (err) {
        showToast(err.message, true);
      }
    });

    const fuBtn = document.createElement('button');
    fuBtn.type = 'button';
    fuBtn.className = 'm0-btn is-sm';
    fuBtn.innerHTML = `${ICONS.calendar}<span>后续跟进</span>`;
    fuBtn.addEventListener('click', () => {
      state.threadRootId = null;
      state.followUpOpen = true;
      renderWorkspace();
    });

    const transferBtn = document.createElement('button');
    transferBtn.type = 'button';
    transferBtn.className = 'm0-btn is-sm';
    transferBtn.innerHTML = `${ICONS.transfer}<span>${iss.assignee ? '转接' : '指派'}</span>`;
    transferBtn.addEventListener('click', () => openTransferDialog(iss));

    actBar.append(watchBtn, fuBtn, transferBtn);

    if (iss.status === 'open' && iss.assignee !== state.user.name) {
      const claimBtn = document.createElement('button');
      claimBtn.type = 'button';
      claimBtn.className = 'm0-btn is-sm is-soft';
      claimBtn.innerHTML = `${ICONS.check}<span>接单</span>`;
      claimBtn.addEventListener('click', () => patchField({ assignee: state.user.name, stage: 'repairing' }, '已认领该议题'));
      actBar.appendChild(claimBtn);
    }

    const toggleStatusBtn = document.createElement('button');
    toggleStatusBtn.type = 'button';
    toggleStatusBtn.className = 'm0-btn is-sm' + (iss.status === 'open' ? '' : ' is-soft');
    toggleStatusBtn.textContent = iss.status === 'open' ? '关闭议题' : '重新打开';
    toggleStatusBtn.addEventListener('click', () => {
      if (iss.status === 'open') {
        patchField({ stage: 'closed' }, '议题已关闭');
      } else {
        patchField({ stage: iss.assignee ? 'repairing' : 'unclaimed' }, '议题已重新打开');
      }
    });
    actBar.appendChild(toggleStatusBtn);

    const canManageIssue = iss.author === state.user.name || state.user.role === 'owner' || state.isLocalPreview;
    if (canManageIssue) {
      const editBtn = document.createElement('button');
      editBtn.type = 'button';
      editBtn.className = 'm0-btn is-sm is-ghost';
      editBtn.title = '编辑标题与描述';
      editBtn.innerHTML = ICONS.edit;
      editBtn.addEventListener('click', () => {
        state.editingIssue = !state.editingIssue;
        renderWorkspace();
      });
      actBar.appendChild(editBtn);

      const delBtn = document.createElement('button');
      delBtn.type = 'button';
      delBtn.className = 'm0-btn is-sm is-ghost is-danger';
      delBtn.title = '删除议题';
      delBtn.innerHTML = ICONS.trash;
      delBtn.addEventListener('click', async () => {
        if (!window.confirm(`确认删除议题 #${iss.number}「${iss.title}」吗？删除后不可恢复。`)) return;
        try {
          await api(`/api/v1/improvement-issues/${iss.number}`, { method: 'DELETE' });
          state.detail = null;
          state.selectedNumber = null;
          showToast(`已删除议题 #${iss.number}`);
          await Promise.all([refreshIssues({ keepSelection: false }), refreshNotifications()]);
        } catch (err) {
          showToast(err.message, true);
        }
      });
      actBar.appendChild(delBtn);
    }

    ctrlRow.appendChild(actBar);
    header.appendChild(ctrlRow);
    pane.appendChild(header);

    // 2. 相关方 & 跟进安排摘要条
    const fuStrip = document.createElement('div');
    fuStrip.className = 'm0-followup-strip';
    const shGroup = document.createElement('div');
    shGroup.className = 'm0-strip-group';
    shGroup.innerHTML = '<span style="color:#6b7688;font-weight:600;">相关方：</span>';
    const stakeholders = iss.stakeholders || [];
    if (!stakeholders.length) {
      const none = document.createElement('span');
      none.style.color = '#8792a6';
      none.textContent = '暂无';
      shGroup.appendChild(none);
    } else {
      stakeholders.forEach((p) => {
        const tag = document.createElement('span');
        tag.className = 'm0-person-tag';
        tag.innerHTML = `<span>${esc(p)}</span>`;
        const rm = document.createElement('button');
        rm.type = 'button';
        rm.textContent = '×';
        rm.title = `移除 ${p}`;
        rm.addEventListener('click', () => patchField({ stakeholders: stakeholders.filter((x) => x !== p) }, `已移除相关方 ${p}`));
        tag.appendChild(rm);
        shGroup.appendChild(tag);
      });
    }
    const addShBtn = document.createElement('button');
    addShBtn.type = 'button';
    addShBtn.className = 'm0-btn is-sm is-ghost';
    addShBtn.style.height = '22px';
    addShBtn.textContent = '+ 添加';
    addShBtn.addEventListener('click', (e) => {
      e.stopPropagation();
      const candidates = state.people.filter((p) => !stakeholders.includes(p)).map((p) => ({ value: p, label: p }));
      openPortalMenu(addShBtn, candidates, '', (val) => patchField({ stakeholders: [...stakeholders, val] }, `已添加相关方 ${val}`), { searchable: true });
    });
    shGroup.appendChild(addShBtn);
    fuStrip.appendChild(shGroup);

    const fu = iss.followUp || {};
    if (fu.personal?.remindAt) {
      const sp = document.createElement('span');
      sp.className = 'm0-fu-pill';
      sp.textContent = `提醒我 · ${formatRelTime(fu.personal.remindAt)}`;
      fuStrip.appendChild(sp);
    }
    if (fu.observation?.enabled) {
      const sp = document.createElement('span');
      sp.className = 'm0-fu-pill';
      sp.textContent = `修后观察 · ${fu.observation.focus ? fu.observation.focus.slice(0, 18) : '观察中'}`;
      fuStrip.appendChild(sp);
    }
    if (fu.evolution?.enabled) {
      const sp = document.createElement('span');
      sp.className = 'm0-fu-pill';
      sp.textContent = `持续演进 · ${fu.evolution.nextStep ? fu.evolution.nextStep.slice(0, 18) : '跟进中'}`;
      fuStrip.appendChild(sp);
    }
    pane.appendChild(fuStrip);

    // 3. 连续对话时间线
    const scroll = document.createElement('div');
    scroll.className = 'm0-thread-scroll';

    // 主楼 Opening Post
    scroll.appendChild(buildOpeningCard(iss));

    // 将根评论与系统动态按时间交错展示
    const { roots, repliesByRoot } = buildCommentThreads(comments);
    const timeline = [
      ...roots.map((c) => ({ type: 'comment', at: c.createdAt, data: c })),
      ...activities
        .filter((a) => a.action !== 'commented' && a.action !== 'created')
        .map((a) => ({ type: 'activity', at: a.createdAt, data: a })),
    ].sort((a, b) => String(a.at).localeCompare(String(b.at)));

    let lastDay = formatDateDay(iss.createdAt);
    timeline.forEach((entry) => {
      const day = formatDateDay(entry.at);
      if (day && day !== lastDay) {
        const sep = document.createElement('div');
        sep.className = 'm0-date-sep';
        sep.textContent = day;
        scroll.appendChild(sep);
        lastDay = day;
      }
      if (entry.type === 'activity') {
        const row = document.createElement('div');
        row.className = 'm0-activity-row';
        row.innerHTML = `<span class="m0-activity-dot"></span><span>${formatActivityText(entry.data)}</span><span style="color:#98a2b3;">· ${esc(formatRelTime(entry.data.createdAt))}</span>`;
        scroll.appendChild(row);
      } else {
        const c = entry.data;
        const replies = repliesByRoot.get(c.id) || [];
        scroll.appendChild(buildCommentCard(iss, c, replies, { inSubThread: false }));
      }
    });

    pane.appendChild(scroll);

    // 4. 底部 M0 回复输入框
    pane.appendChild(buildComposer(iss));

    // 5. 可选右侧滑出抽屉：子话题 OR 后续跟进
    if (state.threadRootId) {
      const rootComment = comments.find((c) => c.id === state.threadRootId);
      if (rootComment) {
        pane.appendChild(buildSubThreadDrawer(iss, rootComment, repliesByRoot.get(rootComment.id) || []));
      }
    } else if (state.followUpOpen) {
      pane.appendChild(buildFollowUpDrawer(iss));
    }
  }

  function buildOpeningCard(iss) {
    const card = document.createElement('article');
    card.className = 'm0-msg is-opening';

    // 悬停表情栏
    card.appendChild(
      buildHoverToolbar({
        reactions: iss.reactions || [],
        onReact: (em) => toggleReaction(iss.number, em, ''),
        onReply: () => {
          state.replyTo = null;
          workspaceEl?.querySelector('#m0-main-composer')?.focus();
        },
      })
    );

    const av = makeAvatarEl(iss.author, false);

    const body = document.createElement('div');
    body.className = 'm0-msg-body';
    body.innerHTML = `
      <div class="m0-msg-head">
        <span class="m0-msg-author">${esc(iss.author)}</span>
        <span class="m0-msg-role">发起人</span>
        <span class="m0-msg-time">${esc(formatRelTime(iss.createdAt))}</span>
      </div>
    `;
    if (iss.description) {
      const textDiv = document.createElement('div');
      textDiv.className = 'm0-msg-text';
      textDiv.innerHTML = formatBodyHtml(iss.description);
      body.appendChild(textDiv);
    }

    // 点选页面组件卡片
    if (iss.targets && iss.targets.length) {
      const tGrid = document.createElement('div');
      tGrid.className = 'm0-targets-grid';
      iss.targets.forEach((t, idx) => {
        const tc = document.createElement('div');
        tc.className = 'm0-target-card';
        const th = document.createElement('div');
        th.className = 'm0-target-head';
        th.innerHTML = `<span class="m0-target-label">点选位置 #${idx + 1} · ${esc(t.text || t.selector || '页面组件')}</span>`;
        const locBtn = document.createElement('button');
        locBtn.type = 'button';
        locBtn.className = 'm0-btn is-sm is-soft';
        locBtn.innerHTML = `${ICONS.locate}<span>回到原页面定位</span>`;
        locBtn.addEventListener('click', () => locateTargetOnPage(t));
        th.appendChild(locBtn);
        tc.appendChild(th);

        if (t.comment) {
          const note = document.createElement('div');
          note.style.cssText = 'font-size:12.5px;color:#131a2b;';
          note.textContent = t.comment;
          tc.appendChild(note);
        }
        if (t.screenshot?.url) {
          const img = document.createElement('img');
          img.className = 'm0-target-shot';
          img.src = t.screenshot.url;
          img.alt = '组件红框截图';
          img.addEventListener('click', () => openLightbox(t.screenshot.url));
          tc.appendChild(img);
        }
        if (t.selector) {
          const det = document.createElement('details');
          det.className = 'm0-target-details';
          det.innerHTML = `<summary>定位详情</summary><code>${esc(t.selector)}</code>`;
          tc.appendChild(det);
        }
        tGrid.appendChild(tc);
      });
      body.appendChild(tGrid);
    }

    if (iss.attachments && iss.attachments.length) {
      body.appendChild(buildAttachmentGrid(iss.attachments));
    }

    const rBar = buildReactionBar(iss.reactions || [], (em) => toggleReaction(iss.number, em, ''));
    if (rBar) body.appendChild(rBar);

    card.append(av, body);
    return card;
  }

  function buildCommentCard(iss, comment, replies, { inSubThread = false } = {}) {
    const card = document.createElement('article');
    card.className = 'm0-msg' + (state.highlightCommentId === comment.id ? ' is-highlighted' : '');
    card.setAttribute('data-comment-id', comment.id);

    const canEdit = comment.author === state.user.name || state.user.role === 'owner' || state.isLocalPreview;
    card.appendChild(
      buildHoverToolbar({
        reactions: comment.reactions || [],
        onReact: (em) => toggleReaction(iss.number, em, comment.id),
        onReply: () => {
          if (inSubThread) {
            const ta = workspaceEl?.querySelector('#m0-thread-composer');
            if (ta) {
              ta.value = `@${comment.author} ` + ta.value;
              ta.focus();
            }
          } else {
            state.replyTo = {
              id: comment.id,
              author: comment.author,
              preview: (comment.body || '附件').slice(0, 48),
            };
            renderWorkspace();
            workspaceEl?.querySelector('#m0-main-composer')?.focus();
          }
        },
        onThread: inSubThread
          ? null
          : () => {
              state.followUpOpen = false;
              state.threadRootId = comment.id;
              renderWorkspace();
            },
        onEdit: canEdit
          ? () => {
              state.editingCommentId = comment.id;
              renderWorkspace();
            }
          : null,
        onDelete: canEdit
          ? async () => {
              if (!window.confirm('确认删除这条留言吗？')) return;
              try {
                state.detail = await api(`/api/v1/improvement-issues/${iss.number}/comments/${comment.id}`, {
                  method: 'DELETE',
                });
                showToast('留言已删除');
                await refreshIssues({ keepSelection: true });
              } catch (err) {
                showToast(err.message, true);
              }
            }
          : null,
      })
    );

    const av = makeAvatarEl(comment.author, true);

    const body = document.createElement('div');
    body.className = 'm0-msg-body';
    body.innerHTML = `
      <div class="m0-msg-head">
        <span class="m0-msg-author">${esc(displayPersonName(comment.author))}</span>
        <span class="m0-msg-time">${esc(formatRelTime(comment.createdAt))}${comment.editedAt ? ' · 已编辑' : ''}</span>
      </div>
    `;

    if (state.editingCommentId === comment.id) {
      const editTa = document.createElement('textarea');
      editTa.className = 'm0-textarea';
      editTa.style.minHeight = '70px';
      editTa.value = comment.body;
      const eRow = document.createElement('div');
      eRow.style.cssText = 'display:flex;gap:6px;justify-content:flex-end;';
      const cb = document.createElement('button');
      cb.type = 'button';
      cb.className = 'm0-btn is-sm';
      cb.textContent = '取消';
      cb.addEventListener('click', () => {
        state.editingCommentId = null;
        renderWorkspace();
      });
      const sb = document.createElement('button');
      sb.type = 'button';
      sb.className = 'm0-btn is-sm is-primary';
      sb.textContent = '保存';
      sb.addEventListener('click', async () => {
        try {
          state.detail = await api(`/api/v1/improvement-issues/${iss.number}/comments/${comment.id}`, {
            method: 'PATCH',
            json: { body: editTa.value.trim() },
          });
          state.editingCommentId = null;
          showToast('留言已更新');
          renderWorkspace();
        } catch (err) {
          showToast(err.message, true);
        }
      });
      eRow.append(cb, sb);
      body.append(editTa, eRow);
    } else if (comment.body) {
      const textDiv = document.createElement('div');
      textDiv.className = 'm0-msg-text';
      textDiv.innerHTML = formatBodyHtml(comment.body);
      body.appendChild(textDiv);
    }

    if (comment.attachments && comment.attachments.length) {
      body.appendChild(buildAttachmentGrid(comment.attachments));
    }

    const rBar = buildReactionBar(comment.reactions || [], (em) => toggleReaction(iss.number, em, comment.id));
    if (rBar) body.appendChild(rBar);

    if (!inSubThread && replies.length > 0) {
      const latest = replies[replies.length - 1];
      const threadBtn = document.createElement('button');
      threadBtn.type = 'button';
      threadBtn.className = 'm0-subthread-link';
      threadBtn.innerHTML = `${ICONS.chat}<span>${replies.length} 条话题回复 · 最近由 ${esc(displayPersonName(latest.author))} 回复 · 查看话题 ›</span>`;
      threadBtn.addEventListener('click', () => {
        state.followUpOpen = false;
        state.threadRootId = comment.id;
        renderWorkspace();
      });
      body.appendChild(threadBtn);
    }

    card.append(av, body);
    return card;
  }

  function buildHoverToolbar({ reactions, onReact, onReply, onThread, onEdit, onDelete }) {
    const bar = document.createElement('div');
    bar.className = 'm0-hover-bar';
    const mine = new Set((reactions || []).filter((r) => (r.users || []).includes(state.user.name)).map((r) => r.emoji));

    QUICK_EMOJIS.forEach((em) => {
      const b = document.createElement('button');
      b.type = 'button';
      b.className = 'm0-hb-btn is-emoji' + (mine.has(em) ? ' is-mine' : '');
      b.textContent = em;
      b.title = em;
      b.addEventListener('click', (e) => {
        e.stopPropagation();
        onReact(em);
      });
      bar.appendChild(b);
    });

    const moreEm = document.createElement('button');
    moreEm.type = 'button';
    moreEm.className = 'm0-hb-btn';
    moreEm.title = '更多表情';
    moreEm.textContent = '☺+';
    moreEm.addEventListener('click', (e) => {
      e.stopPropagation();
      openEmojiPopover(moreEm, mine, (em) => onReact(em));
    });
    bar.appendChild(moreEm);

    const sep = document.createElement('span');
    sep.className = 'm0-hb-sep';
    bar.appendChild(sep);

    if (onReply) {
      const rb = document.createElement('button');
      rb.type = 'button';
      rb.className = 'm0-hb-btn';
      rb.innerHTML = `${ICONS.reply}<span>回复</span>`;
      rb.addEventListener('click', (e) => {
        e.stopPropagation();
        onReply();
      });
      bar.appendChild(rb);
    }
    if (onThread) {
      const tb = document.createElement('button');
      tb.type = 'button';
      tb.className = 'm0-hb-btn';
      tb.innerHTML = `${ICONS.chat}<span>话题</span>`;
      tb.addEventListener('click', (e) => {
        e.stopPropagation();
        onThread();
      });
      bar.appendChild(tb);
    }
    if (onEdit) {
      const eb = document.createElement('button');
      eb.type = 'button';
      eb.className = 'm0-hb-btn';
      eb.title = '编辑';
      eb.innerHTML = ICONS.edit;
      eb.addEventListener('click', (e) => {
        e.stopPropagation();
        onEdit();
      });
      bar.appendChild(eb);
    }
    if (onDelete) {
      const db = document.createElement('button');
      db.type = 'button';
      db.className = 'm0-hb-btn';
      db.style.color = '#dc2626';
      db.title = '删除';
      db.innerHTML = ICONS.trash;
      db.addEventListener('click', (e) => {
        e.stopPropagation();
        onDelete();
      });
      bar.appendChild(db);
    }
    return bar;
  }

  function buildReactionBar(reactions, onReact) {
    if (!reactions || !reactions.length) return null;
    const wrap = document.createElement('div');
    wrap.className = 'm0-reactions';
    reactions.forEach((r) => {
      const mine = (r.users || []).includes(state.user.name);
      const pill = document.createElement('button');
      pill.type = 'button';
      pill.className = 'm0-reaction-pill' + (mine ? ' is-mine' : '');
      pill.title = (r.users || []).join('、');
      pill.innerHTML = `<span>${esc(r.emoji)}</span><span>${esc(formatReactionUsers(r.users))}</span>`;
      pill.addEventListener('click', () => onReact(r.emoji));
      wrap.appendChild(pill);
    });
    return wrap;
  }

  function buildAttachmentGrid(attachments) {
    const grid = document.createElement('div');
    grid.className = 'm0-att-grid';
    attachments.forEach((a) => {
      if (a.image) {
        const img = document.createElement('img');
        img.className = 'm0-att-img';
        img.src = a.url;
        img.alt = a.name;
        img.title = a.name;
        img.addEventListener('click', () => openLightbox(a.url));
        grid.appendChild(img);
      } else {
        const link = document.createElement('a');
        link.className = 'm0-att-file';
        link.href = `${a.url}?download=1`;
        link.target = '_blank';
        link.rel = 'noopener';
        link.innerHTML = `${ICONS.paperclip}<span>${esc(a.name)}</span>`;
        grid.appendChild(link);
      }
    });
    return grid;
  }

  async function toggleReaction(issueNumber, emoji, commentId) {
    try {
      state.detail = await api(`/api/v1/improvement-issues/${issueNumber}/reactions`, {
        method: 'POST',
        json: { emoji, commentId },
      });
      renderWorkspace();
      await refreshNotifications();
    } catch (err) {
      showToast(err.message, true);
    }
  }

  function buildComposer(iss) {
    const wrap = document.createElement('div');
    wrap.className = 'm0-composer';

    if (state.replyTo) {
      const rb = document.createElement('div');
      rb.className = 'm0-reply-banner';
      rb.innerHTML = `<span>回复 <b>${esc(state.replyTo.author)}</b>：${esc(state.replyTo.preview)}</span>`;
      const cx = document.createElement('button');
      cx.type = 'button';
      cx.className = 'm0-btn is-sm is-ghost';
      cx.style.height = '20px';
      cx.textContent = '×';
      cx.addEventListener('click', () => {
        state.replyTo = null;
        renderWorkspace();
      });
      rb.appendChild(cx);
      wrap.appendChild(rb);
    }

    const box = document.createElement('div');
    box.className = 'm0-composer-box';
    const ta = document.createElement('textarea');
    ta.id = 'm0-main-composer';
    ta.className = 'm0-composer-textarea';
    ta.placeholder = '输入回复内容… 输入 @ 提及同事，粘贴可直接发截图，Enter 发送 / Shift+Enter 换行';
    attachMentionAutocomplete(ta);

    const pendingDiv = document.createElement('div');
    pendingDiv.className = 'm0-composer-pending';
    function renderPending() {
      pendingDiv.innerHTML = '';
      pendingDiv.hidden = !state.composerAttachments.length;
      state.composerAttachments.forEach((a, idx) => {
        const chip = document.createElement('span');
        chip.className = 'm0-pending-chip';
        chip.innerHTML = `${a.image ? `<img src="${esc(a.url)}" alt="">` : ''}<span>${esc(a.name)}</span>`;
        const rm = document.createElement('button');
        rm.type = 'button';
        rm.textContent = '×';
        rm.addEventListener('click', () => {
          state.composerAttachments.splice(idx, 1);
          renderPending();
        });
        chip.appendChild(rm);
        pendingDiv.appendChild(chip);
      });
    }
    renderPending();

    ta.addEventListener('paste', async (e) => {
      const files = Array.from(e.clipboardData?.files || []).filter((f) => f.type.startsWith('image/'));
      if (!files.length) return;
      e.preventDefault();
      for (const f of files) {
        try {
          state.composerAttachments.push(await uploadFile(f));
        } catch (err) {
          showToast(err.message, true);
        }
      }
      renderPending();
    });

    const bar = document.createElement('div');
    bar.className = 'm0-composer-bar';
    const tools = document.createElement('div');
    tools.className = 'm0-composer-tools';

    const fileInput = document.createElement('input');
    fileInput.type = 'file';
    fileInput.multiple = true;
    fileInput.hidden = true;
    fileInput.addEventListener('change', async () => {
      for (const f of Array.from(fileInput.files || [])) {
        try {
          state.composerAttachments.push(await uploadFile(f));
        } catch (err) {
          showToast(err.message, true);
        }
      }
      fileInput.value = '';
      renderPending();
    });

    const attBtn = document.createElement('button');
    attBtn.type = 'button';
    attBtn.className = 'm0-btn is-sm is-ghost';
    attBtn.innerHTML = `${ICONS.paperclip}<span>附件</span>`;
    attBtn.addEventListener('click', () => fileInput.click());

    const emBtn = document.createElement('button');
    emBtn.type = 'button';
    emBtn.className = 'm0-btn is-sm is-ghost';
    emBtn.textContent = '☺ 表情';
    emBtn.addEventListener('click', (e) => {
      e.stopPropagation();
      openEmojiPopover(emBtn, null, (em) => {
        ta.value += em;
        ta.focus();
      });
    });

    const atBtn = document.createElement('button');
    atBtn.type = 'button';
    atBtn.className = 'm0-btn is-sm is-ghost';
    atBtn.textContent = '@ 提及';
    atBtn.addEventListener('click', (e) => {
      e.stopPropagation();
      openPortalMenu(atBtn, state.people.map((p) => ({ value: p, label: p })), '', (name) => {
        ta.value += (ta.value && !ta.value.endsWith(' ') ? ' ' : '') + `@${name} `;
        ta.focus();
      }, { searchable: true, placeholder: '搜索同事…' });
    });

    tools.append(fileInput, attBtn, emBtn, atBtn);

    const rightBox = document.createElement('div');
    rightBox.style.cssText = 'display:flex;align-items:center;gap:6px;';
    const sendBtn = document.createElement('button');
    sendBtn.type = 'button';
    sendBtn.className = 'm0-btn is-sm is-primary';
    sendBtn.innerHTML = `${ICONS.send}<span>发送</span>`;

    async function doSend() {
      const text = ta.value.trim();
      if (!text && !state.composerAttachments.length) return;
      if (!(await ensureNamedUser())) return;
      sendBtn.disabled = true;
      try {
        state.detail = await api(`/api/v1/improvement-issues/${iss.number}/comments`, {
          method: 'POST',
          json: {
            body: text,
            replyToId: state.replyTo?.id || null,
            attachmentIds: state.composerAttachments.map((a) => a.id),
          },
        });
        ta.value = '';
        state.replyTo = null;
        state.composerAttachments = [];
        await Promise.all([refreshIssues({ keepSelection: true }), refreshNotifications()]);
        renderWorkspace();
      } catch (err) {
        showToast(err.message, true);
        sendBtn.disabled = false;
      }
    }

    sendBtn.addEventListener('click', doSend);
    ta.addEventListener('keydown', (e) => {
      if (activeMentionMenu) return;
      if (e.key === 'Enter' && !e.shiftKey && !e.isComposing) {
        e.preventDefault();
        doSend();
      }
    });

    rightBox.appendChild(sendBtn);
    bar.append(tools, rightBox);
    box.append(ta, pendingDiv, bar);
    wrap.appendChild(box);
    return wrap;
  }

  /* ==================== 右侧抽屉 1：子话题 (独立会话回复) ==================== */
  function buildSubThreadDrawer(iss, rootComment, replies) {
    const mask = document.createElement('div');
    mask.className = 'm0-drawer-mask';
    mask.addEventListener('click', (e) => {
      if (e.target === mask) {
        state.threadRootId = null;
        renderWorkspace();
      }
    });

    const drawer = document.createElement('div');
    drawer.className = 'm0-drawer';

    const head = document.createElement('div');
    head.className = 'm0-drawer-head';
    head.innerHTML = `<h3>话题讨论（${replies.length} 条回复）</h3>`;
    const closeB = document.createElement('button');
    closeB.type = 'button';
    closeB.className = 'm0-btn is-sm is-ghost';
    closeB.innerHTML = ICONS.close;
    closeB.addEventListener('click', () => {
      state.threadRootId = null;
      renderWorkspace();
    });
    head.appendChild(closeB);

    const body = document.createElement('div');
    body.className = 'm0-drawer-body';
    body.appendChild(buildCommentCard(iss, rootComment, [], { inSubThread: true }));

    const sep = document.createElement('div');
    sep.className = 'm0-date-sep';
    sep.textContent = replies.length ? `${replies.length} 条话题回复` : '开始该条留言的话题讨论';
    body.appendChild(sep);

    replies.forEach((rep) => {
      body.appendChild(buildCommentCard(iss, rep, [], { inSubThread: true }));
    });

    const foot = document.createElement('div');
    foot.className = 'm0-drawer-foot';
    foot.style.cssText = 'flex-direction:column;align-items:stretch;gap:8px;';
    const ta = document.createElement('textarea');
    ta.id = 'm0-thread-composer';
    ta.className = 'm0-textarea';
    ta.style.minHeight = '66px';
    ta.placeholder = `在话题中回复 ${rootComment.author}… 输入 @ 提及同事`;
    attachMentionAutocomplete(ta);
    const fRow = document.createElement('div');
    fRow.style.cssText = 'display:flex;justify-content:flex-end;gap:8px;';
    const sendB = document.createElement('button');
    sendB.type = 'button';
    sendB.className = 'm0-btn is-sm is-primary';
    sendB.innerHTML = `${ICONS.send}<span>发送话题回复</span>`;
    async function sendThreadReply() {
      const txt = ta.value.trim();
      if (!txt) return;
      sendB.disabled = true;
      try {
        state.detail = await api(`/api/v1/improvement-issues/${iss.number}/comments`, {
          method: 'POST',
          json: { body: txt, replyToId: rootComment.id },
        });
        await Promise.all([refreshIssues({ keepSelection: true }), refreshNotifications()]);
        renderWorkspace();
      } catch (err) {
        showToast(err.message, true);
        sendB.disabled = false;
      }
    }
    sendB.addEventListener('click', sendThreadReply);
    ta.addEventListener('keydown', (e) => {
      if (activeMentionMenu) return;
      if (e.key === 'Enter' && !e.shiftKey && !e.isComposing) {
        e.preventDefault();
        sendThreadReply();
      }
    });
    fRow.appendChild(sendB);
    foot.append(ta, fRow);

    drawer.append(head, body, foot);
    mask.appendChild(drawer);
    return mask;
  }

  /* ==================== 右侧抽屉 2：后续跟进 (对标 M0 IssueFollowUp) ==================== */
  function buildFollowUpDrawer(iss) {
    const mask = document.createElement('div');
    mask.className = 'm0-drawer-mask';
    mask.addEventListener('click', (e) => {
      if (e.target === mask) {
        state.followUpOpen = false;
        renderWorkspace();
      }
    });

    const fu = iss.followUp || {};
    let remindAt = fu.personal?.remindAt || '';
    let obs = fu.observation ? { ...fu.observation } : { enabled: false, focus: '', until: '', status: 'watching' };
    let evo = fu.evolution ? { ...fu.evolution } : { enabled: false, nextStep: '', reviewAt: '' };

    const drawer = document.createElement('div');
    drawer.className = 'm0-drawer';

    const head = document.createElement('div');
    head.className = 'm0-drawer-head';
    head.innerHTML = `<h3>后续跟进 · #${iss.number}</h3>`;
    const closeB = document.createElement('button');
    closeB.type = 'button';
    closeB.className = 'm0-btn is-sm is-ghost';
    closeB.innerHTML = ICONS.close;
    closeB.addEventListener('click', () => {
      state.followUpOpen = false;
      renderWorkspace();
    });
    head.appendChild(closeB);

    const body = document.createElement('div');
    body.className = 'm0-drawer-body';

    function renderFuBody() {
      body.innerHTML = '';

      // 1. 提醒我
      const c1 = document.createElement('div');
      c1.className = 'm0-fu-card';
      c1.innerHTML = `<div class="m0-fu-card-head"><strong>提醒我</strong><span style="font-size:11px;color:#6b7688;">仅自己可见</span></div>`;
      const remLabel = document.createElement('div');
      remLabel.style.cssText = 'font-size:12px;color:#4a5668;';
      remLabel.textContent = remindAt ? `已设提醒：${new Date(remindAt).toLocaleString('zh-CN')}` : '未设置个人回访提醒';
      const remBtns = document.createElement('div');
      remBtns.style.cssText = 'display:flex;gap:6px;flex-wrap:wrap;';
      [
        { label: '明天 09:00', days: 1 },
        { label: '一周后 09:00', days: 7 },
      ].forEach((preset) => {
        const pb = document.createElement('button');
        pb.type = 'button';
        pb.className = 'm0-btn is-sm';
        pb.textContent = preset.label;
        pb.addEventListener('click', () => {
          const d = new Date();
          d.setDate(d.getDate() + preset.days);
          d.setHours(9, 0, 0, 0);
          remindAt = d.toISOString();
          renderFuBody();
        });
        remBtns.appendChild(pb);
      });
      if (remindAt) {
        const clr = document.createElement('button');
        clr.type = 'button';
        clr.className = 'm0-btn is-sm is-ghost is-danger';
        clr.textContent = '取消提醒';
        clr.addEventListener('click', () => {
          remindAt = '';
          renderFuBody();
        });
        remBtns.appendChild(clr);
      }
      c1.append(remLabel, remBtns);
      body.appendChild(c1);

      // 2. 修后观察
      const c2 = document.createElement('div');
      c2.className = 'm0-fu-card';
      const h2 = document.createElement('div');
      h2.className = 'm0-fu-card-head';
      h2.innerHTML = '<strong>修后观察</strong>';
      const sw2 = document.createElement('button');
      sw2.type = 'button';
      sw2.className = 'm0-switch' + (obs.enabled ? ' is-on' : '');
      sw2.addEventListener('click', () => {
        obs.enabled = !obs.enabled;
        renderFuBody();
      });
      h2.appendChild(sw2);
      c2.appendChild(h2);
      if (obs.enabled) {
        const ta2 = document.createElement('textarea');
        ta2.className = 'm0-textarea';
        ta2.style.minHeight = '64px';
        ta2.placeholder = '记录观察重点（例如：评审后数据口径是否已由财务确认）';
        ta2.value = obs.focus || '';
        ta2.addEventListener('input', () => {
          obs.focus = ta2.value;
        });
        c2.appendChild(ta2);
      } else {
        const p2 = document.createElement('div');
        p2.style.cssText = 'font-size:11.5px;color:#6b7688;';
        p2.textContent = '关闭议题后，仍可保留一段观察期复核落实效果。';
        c2.appendChild(p2);
      }
      body.appendChild(c2);

      // 3. 持续演进
      const c3 = document.createElement('div');
      c3.className = 'm0-fu-card';
      const h3 = document.createElement('div');
      h3.className = 'm0-fu-card-head';
      h3.innerHTML = '<strong>持续演进</strong>';
      const sw3 = document.createElement('button');
      sw3.type = 'button';
      sw3.className = 'm0-switch' + (evo.enabled ? ' is-on' : '');
      sw3.addEventListener('click', () => {
        evo.enabled = !evo.enabled;
        renderFuBody();
      });
      h3.appendChild(sw3);
      c3.appendChild(h3);
      if (evo.enabled) {
        const ta3 = document.createElement('textarea');
        ta3.className = 'm0-textarea';
        ta3.style.minHeight = '64px';
        ta3.placeholder = '下一步推进方向与回顾节点';
        ta3.value = evo.nextStep || '';
        ta3.addEventListener('input', () => {
          evo.nextStep = ta3.value;
        });
        c3.appendChild(ta3);
      } else {
        const p3 = document.createElement('div');
        p3.style.cssText = 'font-size:11.5px;color:#6b7688;';
        p3.textContent = '记录下一步演进方向，定期回到本议题继续推进。';
        c3.appendChild(p3);
      }
      body.appendChild(c3);
    }

    renderFuBody();

    const foot = document.createElement('div');
    foot.className = 'm0-drawer-foot';
    const cBtn = document.createElement('button');
    cBtn.type = 'button';
    cBtn.className = 'm0-btn';
    cBtn.textContent = '收起';
    cBtn.addEventListener('click', () => {
      state.followUpOpen = false;
      renderWorkspace();
    });
    const sBtn = document.createElement('button');
    sBtn.type = 'button';
    sBtn.className = 'm0-btn is-primary';
    sBtn.textContent = '保存安排';
    sBtn.addEventListener('click', async () => {
      try {
        state.detail = await api(`/api/v1/improvement-issues/${iss.number}`, {
          method: 'PATCH',
          json: {
            followUp: {
              remindAt,
              observation: obs.enabled ? obs : null,
              evolution: evo.enabled ? evo : null,
            },
          },
        });
        state.followUpOpen = false;
        showToast('跟进安排已保存');
        renderWorkspace();
      } catch (err) {
        showToast(err.message, true);
      }
    });
    foot.append(cBtn, sBtn);

    drawer.append(head, body, foot);
    mask.appendChild(drawer);
    return mask;
  }

  /* ==================== 指派 / 转接弹窗 ==================== */
  function openTransferDialog(iss) {
    const backdrop = document.createElement('div');
    backdrop.className = 'm0-modal-backdrop';
    backdrop.setAttribute('data-local-development-ui', '1');
    let selectedAssignee = iss.assignee || state.people.find((p) => p !== state.user.name) || state.user.name;

    const dlg = document.createElement('div');
    dlg.className = 'm0-dialog';
    dlg.innerHTML = `<div class="m0-modal-head"><h3>${iss.assignee ? '转接工单' : '指派认领人'} · #${iss.number}</h3></div>`;

    const body = document.createElement('div');
    body.className = 'm0-dialog-body';

    const f1 = document.createElement('div');
    f1.className = 'm0-field';
    f1.innerHTML = '<label>目标认领人</label>';
    const renderSelect = () => {
      f1.querySelector('.m0-select-btn')?.remove();
      f1.appendChild(
        makeSelectButton({
          options: [{ value: '', label: '释放为待认领' }, ...state.people.map((p) => ({ value: p, label: p }))],
          value: selectedAssignee,
          full: true,
          searchable: true,
          onChange: (v) => {
            selectedAssignee = v;
            renderSelect();
          },
        })
      );
    };
    renderSelect();

    const f2 = document.createElement('div');
    f2.className = 'm0-field';
    f2.innerHTML = '<label>转接说明 <small>选填，将附带在对方通知中</small></label>';
    const noteIn = document.createElement('textarea');
    noteIn.className = 'm0-textarea';
    noteIn.style.minHeight = '76px';
    noteIn.placeholder = '例如：已核对完欧洲口径，请补充日本区数据并确认';
    f2.appendChild(noteIn);
    body.append(f1, f2);

    const foot = document.createElement('div');
    foot.className = 'm0-dialog-foot';
    const cancel = document.createElement('button');
    cancel.type = 'button';
    cancel.className = 'm0-btn';
    cancel.textContent = '取消';
    cancel.addEventListener('click', () => backdrop.remove());
    const ok = document.createElement('button');
    ok.type = 'button';
    ok.className = 'm0-btn is-primary';
    ok.textContent = selectedAssignee ? '确认转接并通知' : '确认';
    ok.addEventListener('click', async () => {
      ok.disabled = true;
      try {
        state.detail = await api(`/api/v1/improvement-issues/${iss.number}`, {
          method: 'PATCH',
          json: {
            assignee: selectedAssignee,
            stage: selectedAssignee ? 'repairing' : 'unclaimed',
            handoffNote: noteIn.value.trim(),
          },
        });
        backdrop.remove();
        showToast(selectedAssignee ? `已转接给 ${selectedAssignee} 并发送通知` : '已释放为待认领');
        await Promise.all([refreshIssues({ keepSelection: true }), refreshNotifications()]);
      } catch (err) {
        showToast(err.message, true);
        ok.disabled = false;
      }
    });
    foot.append(cancel, ok);

    dlg.append(body, foot);
    backdrop.appendChild(dlg);
    backdrop.addEventListener('click', (e) => {
      if (e.target === backdrop) backdrop.remove();
    });
    document.body.appendChild(backdrop);
  }

  /* ==================== 完整 M0 双栏通知中心 (MentionInboxList + NotificationCenter) ==================== */
  async function openNotifModal() {
    closePortal();
    state.notifOpen = true;
    await refreshNotifications();
    renderNotifModal();
  }

  function closeNotifModal() {
    closePortal();
    state.notifOpen = false;
    if (notifModalBackdrop) {
      notifModalBackdrop.remove();
      notifModalBackdrop = null;
    }
  }

  function renderNotifModal() {
    if (!state.notifOpen) return;
    if (!notifModalBackdrop) {
      notifModalBackdrop = document.createElement('div');
      notifModalBackdrop.className = 'm0-modal-backdrop';
      notifModalBackdrop.setAttribute('data-local-development-ui', '1');
      notifModalBackdrop.addEventListener('click', (e) => {
        if (e.target === notifModalBackdrop) closeNotifModal();
      });
      document.body.appendChild(notifModalBackdrop);
    }

    // 过滤 & 按议题聚合
    const rawItems = state.notifReactionPref
      ? state.notifItems
      : state.notifItems.filter((x) => x.kind !== 'reaction');
    const q = state.notifQuery.trim().toLowerCase().replace(/^#/, '');
    const groupedAll = new Map();
    const groupedVisible = new Map();

    rawItems.forEach((item) => {
      const arr = groupedAll.get(item.issueNumber) || [];
      arr.push(item);
      groupedAll.set(item.issueNumber, arr);

      const matchesKind =
        state.notifKind === 'all' ||
        (state.notifKind === 'status'
          ? !['mention', 'reply', 'reaction'].includes(item.kind)
          : item.kind === state.notifKind);
      if (!matchesKind) return;
      if (q && !`${item.issueNumber} ${item.issueTitle} ${item.summary} ${item.actor}`.toLowerCase().includes(q)) return;
      if (state.notifUnreadOnly && item.read && state.notifSelectedIssue !== item.issueNumber) return;

      const vis = groupedVisible.get(item.issueNumber) || [];
      vis.push(item);
      groupedVisible.set(item.issueNumber, vis);
    });

    const unreadIssueNums = [...groupedVisible.entries()]
      .filter(([, evs]) => evs.some((x) => !x.read))
      .map(([num]) => num);
    const checkedValid = unreadIssueNums.filter((n) => state.notifCheckedIssues.has(n));

    notifModalBackdrop.innerHTML = '';
    const modal = document.createElement('div');
    modal.className = 'm0-notif-modal';

    // Modal Header
    const mHead = document.createElement('div');
    mHead.className = 'm0-modal-head';
    mHead.innerHTML = `
      <div class="m0-modal-head-left">
        ${ICONS.bell}
        <h3>通知中心</h3>
        <span class="m0-dock-badge is-red ${state.notifUnreadCount === 0 ? 'is-zero' : ''}">${state.notifUnreadCount}</span>
        <span style="font-size:12px;color:#6b7688;margin-left:4px;">当前身份：${esc(state.user.name)}</span>
      </div>
    `;
    const mHeadRight = document.createElement('div');
    mHeadRight.style.cssText = 'display:inline-flex;align-items:center;gap:8px;';
    const mReadAll = document.createElement('button');
    mReadAll.type = 'button';
    mReadAll.className = 'm0-btn' + ((checkedValid.length || state.notifUnreadCount > 0) ? ' is-primary' : '');
    mReadAll.style.cssText = 'padding:5px 13px;font-size:12.5px;font-weight:700;';
    mReadAll.disabled = checkedValid.length ? false : state.notifUnreadCount === 0;
    mReadAll.textContent = checkedValid.length ? `✓ 所选已读 (${checkedValid.length})` : (state.notifUnreadCount > 0 ? `✓ 全部已读 (${state.notifUnreadCount})` : '✓ 全部已读');
    mReadAll.addEventListener('click', async () => {
      const payload = checkedValid.length ? { issueNumbers: checkedValid } : { all: true };
      await api('/api/v1/notifications/read', { method: 'POST', json: payload });
      state.notifCheckedIssues.clear();
      await Promise.all([refreshNotifications(), refreshIssues({ keepSelection: true })]);
    });
    const mPick = document.createElement('button');
    mPick.type = 'button';
    mPick.className = 'm0-btn is-sm is-soft';
    mPick.setAttribute('data-m0-pick-ignore', '1');
    mPick.title = '点选当前弹窗内任意区域截图提意见 (Shift+C)';
    mPick.innerHTML = `${ICONS.crosshair}<span>提意见</span>`;
    mPick.addEventListener('click', () => startPickMode());

    const mClose = document.createElement('button');
    mClose.type = 'button';
    mClose.className = 'm0-btn is-sm is-ghost';
    mClose.setAttribute('data-m0-pick-ignore', '1');
    mClose.innerHTML = ICONS.close;
    mClose.addEventListener('click', closeNotifModal);
    mHeadRight.append(mReadAll, mPick, mClose);
    mHead.appendChild(mHeadRight);

    // Dual-pane body
    const body = document.createElement('div');
    body.className = 'm0-notif-body';

    // Left pane
    const left = document.createElement('div');
    left.className = 'm0-notif-list-pane';
    const filters = document.createElement('div');
    filters.className = 'm0-notif-filters';

    const sWrap = document.createElement('div');
    sWrap.className = 'm0-search-wrap';
    sWrap.innerHTML = ICONS.search;
    const sIn = document.createElement('input');
    sIn.className = 'm0-input';
    sIn.placeholder = '搜索编号、标题或发言人…';
    sIn.value = state.notifQuery;
    sIn.addEventListener('input', () => {
      state.notifQuery = sIn.value;
      renderNotifModal();
    });
    sWrap.appendChild(sIn);
    filters.appendChild(sWrap);

    const row1 = document.createElement('div');
    row1.className = 'm0-notif-row-between';
    const seg = document.createElement('div');
    seg.className = 'm0-seg';
    const bAll = document.createElement('button');
    bAll.type = 'button';
    bAll.className = !state.notifUnreadOnly ? 'is-active' : '';
    bAll.textContent = '全部';
    bAll.addEventListener('click', () => {
      state.notifUnreadOnly = false;
      renderNotifModal();
    });
    const bUnread = document.createElement('button');
    bUnread.type = 'button';
    bUnread.className = state.notifUnreadOnly ? 'is-active' : '';
    bUnread.textContent = `未读 ${state.notifUnreadCount}`;
    bUnread.addEventListener('click', () => {
      state.notifUnreadOnly = true;
      renderNotifModal();
    });
    seg.append(bAll, bUnread);
    row1.append(
      seg,
      makeSelectButton({
        options: NOTIF_KINDS,
        value: state.notifKind,
        compact: true,
        onChange: (v) => {
          state.notifKind = v;
          renderNotifModal();
        },
      })
    );
    filters.appendChild(row1);

    const prefRow = document.createElement('div');
    prefRow.className = 'm0-notif-row-between';
    prefRow.style.cssText = 'font-size:11.5px;color:#4a5668;';
    prefRow.innerHTML = '<span>接收表情回应通知</span>';
    const rSw = document.createElement('button');
    rSw.type = 'button';
    rSw.className = 'm0-switch' + (state.notifReactionPref ? ' is-on' : '');
    rSw.addEventListener('click', () => {
      state.notifReactionPref = !state.notifReactionPref;
      localStorage.setItem('m0_notif_reactions', state.notifReactionPref ? '1' : '0');
      refreshNotifications();
    });
    prefRow.appendChild(rSw);
    filters.appendChild(prefRow);

    const batchRow = document.createElement('div');
    batchRow.className = 'm0-notif-batch';
    const chkAll = document.createElement('input');
    chkAll.type = 'checkbox';
    chkAll.disabled = !unreadIssueNums.length;
    chkAll.checked = unreadIssueNums.length > 0 && checkedValid.length === unreadIssueNums.length;
    chkAll.addEventListener('change', () => {
      state.notifCheckedIssues = chkAll.checked ? new Set(unreadIssueNums) : new Set();
      renderNotifModal();
    });
    const countSpan = document.createElement('span');
    countSpan.textContent = checkedValid.length ? `已选 ${checkedValid.length} 个议题` : `${groupedVisible.size} 个议题`;
    batchRow.append(chkAll, countSpan);
    filters.appendChild(batchRow);
    left.appendChild(filters);

    const ul = document.createElement('ul');
    ul.className = 'm0-notif-ul';
    if (!groupedVisible.size) {
      ul.innerHTML = `<div class="m0-empty" style="padding:36px 16px;"><strong>${state.notifUnreadOnly ? '没有未读通知' : '暂无议题动态'}</strong><p>有人 @ 你、回复你、对你回应表情，或将工单指派/转接给你时，通知会实时出现在这里。</p></div>`;
    } else {
      for (const [issueNum, evs] of groupedVisible.entries()) {
        const latest = evs[0];
        const fullGroup = groupedAll.get(issueNum) || evs;
        const unreadInGroup = fullGroup.filter((x) => !x.read).length;
        const li = document.createElement('li');
        li.className = 'm0-notif-item' + (state.notifSelectedIssue === issueNum ? ' is-selected' : '');

        const cb = document.createElement('input');
        cb.type = 'checkbox';
        cb.disabled = unreadInGroup === 0;
        cb.checked = unreadInGroup > 0 && state.notifCheckedIssues.has(issueNum);
        cb.addEventListener('click', (e) => e.stopPropagation());
        cb.addEventListener('change', () => {
          if (cb.checked) state.notifCheckedIssues.add(issueNum);
          else state.notifCheckedIssues.delete(issueNum);
          renderNotifModal();
        });

        const content = document.createElement('div');
        content.className = 'm0-notif-item-content';
        content.innerHTML = `
          <div class="m0-notif-item-title">#${issueNum} · ${esc(latest.issueTitle)}</div>
          <div class="m0-notif-item-summary">${esc(latest.summary)}</div>
          <div class="m0-notif-item-meta">
            <span>${unreadInGroup > 0 ? `<b class="m0-notif-unread-tag">${unreadInGroup} 条未读</b>` : '已读'}${fullGroup.length > 1 ? ` · ${fullGroup.length} 条动态` : ''}</span>
            <span>${esc(formatRelTime(latest.createdAt))}</span>
          </div>
        `;
        li.append(cb, content);
        li.addEventListener('click', async () => {
          state.notifSelectedIssue = issueNum;
          state.notifSelectedEventId = latest.id;
          if (unreadInGroup > 0) {
            await api('/api/v1/notifications/read', { method: 'POST', json: { issueNumber: issueNum } });
            await refreshNotifications();
          }
          try {
            const qs = state.user.name ? `?viewer=${encodeURIComponent(state.user.name)}` : '';
            state.notifDetail = await api(`/api/v1/improvement-issues/${issueNum}${qs}`);
          } catch {
            state.notifDetail = null;
          }
          renderNotifModal();
          await refreshIssues({ keepSelection: true });
        });
        ul.appendChild(li);
      }
    }
    left.appendChild(ul);

    // Right pane: 选中的通知对应议题上下文 + 快速回复 + 跳转工单中心
    const right = document.createElement('div');
    right.className = 'm0-notif-detail-pane';
    if (!state.notifSelectedIssue || !state.notifDetail?.issue) {
      right.innerHTML = '<div class="m0-empty" style="margin:auto;"><strong>选择左侧一条通知</strong><p>点击即可标为已读、查看完整讨论并直接回复，或一键跳转至工单中心定位处理。</p></div>';
    } else {
      const nd = state.notifDetail;
      const iss = nd.issue;
      const evs = groupedAll.get(iss.number) || [];
      const activeEv = evs.find((x) => x.id === state.notifSelectedEventId) || evs[0];

      const dTop = document.createElement('div');
      dTop.className = 'm0-notif-detail-top';
      dTop.innerHTML = `<span>${activeEv ? esc(activeEv.summary) : ''}</span>`;
      const jumpBtn = document.createElement('button');
      jumpBtn.type = 'button';
      jumpBtn.className = 'm0-btn is-sm is-primary';
      jumpBtn.innerHTML = `${ICONS.locate}<span>在工单中心打开</span>`;
      jumpBtn.addEventListener('click', async () => {
        const targetNum = iss.number;
        const targetCid = activeEv?.commentId || null;
        closeNotifModal();
        await openWorkspace('detail', targetNum, targetCid);
      });
      dTop.appendChild(jumpBtn);
      right.appendChild(dTop);

      const dScroll = document.createElement('div');
      dScroll.className = 'm0-thread-scroll';
      dScroll.innerHTML = `
        <div style="padding-bottom:8px;border-bottom:1px solid #eef1f6;">
          <div style="display:flex;align-items:center;gap:6px;margin-bottom:4px;">
            <span class="m0-tag is-stage-${esc(iss.stage)}">${esc(STAGE_LABEL[iss.stage] || iss.stage)}</span>
            <strong style="font-size:15px;">#${iss.number} ${esc(iss.title)}</strong>
          </div>
          <div style="font-size:12px;color:#6b7688;">发起人：${esc(iss.author)} · 认领人：${esc(iss.assignee || '待认领')}</div>
        </div>
      `;
      dScroll.appendChild(buildOpeningCard(iss));
      (nd.comments || []).forEach((c) => {
        const msg = document.createElement('div');
        msg.className = 'm0-msg' + (activeEv?.commentId === c.id ? ' is-highlighted' : '');
        const av = makeAvatarEl(c.author, true);
        const bodyDiv = document.createElement('div');
        bodyDiv.className = 'm0-msg-body';
        bodyDiv.innerHTML = `
          <div class="m0-msg-head"><span class="m0-msg-author">${esc(displayPersonName(c.author))}</span><span class="m0-msg-time">${esc(formatRelTime(c.createdAt))}</span></div>
          ${c.body ? `<div class="m0-msg-text">${formatBodyHtml(c.body)}</div>` : ''}
        `;
        if (c.attachments && c.attachments.length) {
          bodyDiv.appendChild(buildAttachmentGrid(c.attachments));
        }
        msg.append(av, bodyDiv);
        dScroll.appendChild(msg);
      });
      right.appendChild(dScroll);

      // 通知中心内置快速回复框
      const qComp = document.createElement('div');
      qComp.className = 'm0-composer';
      qComp.style.padding = '10px 16px';
      const qBox = document.createElement('div');
      qBox.className = 'm0-composer-box';
      const qTa = document.createElement('textarea');
      qTa.className = 'm0-composer-textarea';
      qTa.style.minHeight = '48px';
      qTa.placeholder = '在此直接回复该议题（Enter 发送）…';
      attachMentionAutocomplete(qTa);
      const qBar = document.createElement('div');
      qBar.className = 'm0-composer-bar';
      qBar.style.justifyContent = 'flex-end';
      const qSend = document.createElement('button');
      qSend.type = 'button';
      qSend.className = 'm0-btn is-sm is-primary';
      qSend.innerHTML = `${ICONS.send}<span>快速回复</span>`;
      async function sendQuick() {
        const txt = qTa.value.trim();
        if (!txt) return;
        qSend.disabled = true;
        try {
          state.notifDetail = await api(`/api/v1/improvement-issues/${iss.number}/comments`, {
            method: 'POST',
            json: { body: txt },
          });
          qTa.value = '';
          showToast('回复已发送');
          await Promise.all([refreshNotifications(), refreshIssues({ keepSelection: true })]);
          renderNotifModal();
        } catch (err) {
          showToast(err.message, true);
          qSend.disabled = false;
        }
      }
      qSend.addEventListener('click', sendQuick);
      qTa.addEventListener('keydown', (e) => {
        if (activeMentionMenu) return;
        if (e.key === 'Enter' && !e.shiftKey && !e.isComposing) {
          e.preventDefault();
          sendQuick();
        }
      });
      qBar.appendChild(qSend);
      qBox.append(qTa, qBar);
      qComp.appendChild(qBox);
      right.appendChild(qComp);
    }

    body.append(left, right);
    modal.append(mHead, body);
    notifModalBackdrop.appendChild(modal);
  }

  /* ==================== 全局快捷键 & 引导启动 ==================== */
  window.addEventListener('m0-close-workspace', () => {
    closeWorkspace();
    closeNotifModal();
  });
  document.addEventListener('keydown', (e) => {
    const tag = (e.target?.tagName || '').toLowerCase();
    const editing = tag === 'input' || tag === 'textarea' || e.target?.isContentEditable;
    if (!editing && e.shiftKey && !e.metaKey && !e.ctrlKey && !e.altKey && (e.key === 'C' || e.key === 'c')) {
      e.preventDefault();
      activate('pick');
    }
  });

  function showOnboarding(force = false) {
    if (!force && localStorage.getItem('m0_onboard_seen_v2') === '1') return;
    if (state.workspaceOpen || state.picking) return;
    document.getElementById('m0-onboard-card')?.remove();

    const pickBtn = document.getElementById('m0-dock-pick');
    if (pickBtn) pickBtn.classList.add('is-guided');

    const steps = [
      {
        title: '1 / 3 · 哪里不对，点哪里自动红框截图',
        desc: '点击右上角「提意见」或按 Shift+C，直接点击页面任意数字、卡片或图表，系统自动截取红框画面并精准定位原位置。',
        stage: `
          <div class="m0-ob-mock-grid">
            <div class="m0-ob-mock-card"><div class="m0-ob-mock-line" style="width:60%"></div><div class="m0-ob-mock-val">核心指标 A</div><div class="m0-ob-mock-line" style="width:80%"></div></div>
            <div class="m0-ob-mock-card">
              <div class="m0-ob-mock-line" style="width:55%"></div>
              <div class="m0-ob-mock-val" style="color:#1e4dcc;">示例卡片 B</div>
              <div class="m0-ob-mock-line" style="width:70%"></div>
              <div class="m0-ob-redbox"></div>
            </div>
            <div class="m0-ob-mock-card"><div class="m0-ob-mock-line" style="width:65%"></div><div class="m0-ob-mock-val">重点任务 C</div><div class="m0-ob-mock-line" style="width:75%"></div></div>
          </div>
          <svg class="m0-ob-cursor" viewBox="0 0 24 24" fill="currentColor"><path d="M5 3l14 9-6.2 1.8L10 20z"/></svg>
        `,
      },
      {
        title: '2 / 3 · 截图、文档链接与 @同事 都能直接贴',
        desc: '输入框支持 Markdown / SVG / HTML、Ctrl/Cmd+V 贴截图和 @同事；按 Cmd/Ctrl+Enter 秒发并自动回到刚才阅读的位置。<div class="m0-feishu-warn" style="margin-top:8px;"><strong>⚠️ 提醒：</strong>如贴外部文档链接，请确保已给 <strong>项目负责人</strong> 开通查看权限！</div>',
        stage: `
          <div class="m0-ob-compose-demo">
            <div style="font-size:12px;color:#131a2b;font-weight:500;">此处指标口径待与最新数据源核对，详见附件…</div>
            <div class="m0-ob-chips">
              <span class="m0-ob-chip">📎 参考截图.webp</span>
              <span class="m0-ob-chip">🔗 文档链接（确认权限）</span>
              <span class="m0-ob-chip">@同事确认</span>
            </div>
          </div>
        `,
      },
      {
        title: '3 / 3 · 选好你的名字，改完自动发通知',
        desc: '首次提单请先选或输入你的姓名；后台统一修改闭环后，右上角「通知」红点会第一时间提醒你回来核对。',
        stage: `
          <div class="m0-ob-flow-demo">
            <div class="m0-ob-flow-node"><span>① 提交意见</span><span style="font-size:10px;color:#8792a6;">选好自己姓名</span></div>
            <span style="color:#98a2b3;">→</span>
            <div class="m0-ob-flow-node is-hi"><span>② 后台统一改</span><span style="font-size:10px;">热更新并回单</span></div>
            <span style="color:#98a2b3;">→</span>
            <div class="m0-ob-flow-node"><span class="m0-ob-bell-anim">${ICONS.bell}</span><span style="color:#dc2626;">③ 收到红点通知</span></div>
          </div>
        `,
      },
    ];

    let idx = 0;
    const card = document.createElement('div');
    card.id = 'm0-onboard-card';
    card.className = 'm0-onboard-card';
    card.setAttribute('data-local-development-ui', '1');

    const dismiss = () => {
      localStorage.setItem('m0_onboard_seen_v2', '1');
      if (pickBtn) pickBtn.classList.remove('is-guided');
      card.remove();
    };

    function renderStep() {
      const s = steps[idx];
      card.innerHTML = `
        <div class="m0-onboard-head">
          <span class="m0-onboard-kicker">页面评审指引</span>
          <div class="m0-onboard-steps">
            ${steps.map((_, i) => `<button type="button" class="m0-ob-dot ${i === idx ? 'is-active' : ''}" data-step="${i}" aria-label="第 ${i + 1} 步"></button>`).join('')}
          </div>
        </div>
        <div class="m0-ob-stage">${s.stage}</div>
        <h3 class="m0-onboard-title">${s.title}</h3>
        <div class="m0-onboard-desc">${s.desc}</div>
        <div class="m0-onboard-foot">
          <button type="button" class="m0-btn is-sm is-ghost" id="m0-ob-skip">跳过</button>
          <div class="m0-onboard-foot-r">
            ${idx > 0 ? '<button type="button" class="m0-btn is-sm" id="m0-ob-prev">上一步</button>' : ''}
            ${idx < steps.length - 1
              ? '<button type="button" class="m0-btn is-sm is-primary" id="m0-ob-next">下一步</button>'
              : '<button type="button" class="m0-btn is-sm is-primary" id="m0-ob-try">试一下点选提意见</button>'}
          </div>
        </div>
      `;
      card.querySelectorAll('.m0-ob-dot').forEach((d) => {
        d.addEventListener('click', () => {
          idx = Number(d.dataset.step);
          renderStep();
        });
      });
      card.querySelector('#m0-ob-skip').addEventListener('click', dismiss);
      card.querySelector('#m0-ob-prev')?.addEventListener('click', () => {
        idx = Math.max(0, idx - 1);
        renderStep();
      });
      card.querySelector('#m0-ob-next')?.addEventListener('click', () => {
        idx = Math.min(steps.length - 1, idx + 1);
        renderStep();
      });
      card.querySelector('#m0-ob-try')?.addEventListener('click', () => {
        dismiss();
        startPickMode();
      });
    }

    renderStep();
    if (pickBtn) pickBtn.addEventListener('click', dismiss, { once: true });
    document.body.appendChild(card);
  }

  document.addEventListener('keydown', event => {
    if (event.key === 'Escape' && !event.isComposing && !state.picking) {
      if (activePortalClose || activeMentionMenu || event.target.closest?.('.m0-code-fs-overlay')) return;
      if (state.notifOpen || state.workspaceOpen) {
        event.preventDefault();
        event.stopPropagation();
        if (state.notifOpen) closeNotifModal();
        else {
          closeWorkspace();
          document.getElementById('m0-dock-issues')?.focus();
        }
      }
      return;
    }
    if ((state.workspaceOpen || state.notifOpen || state.picking) &&
        ['arrowleft','arrowright','arrowdown','arrowup',' ','f','p','o'].includes(event.key.toLowerCase())) {
      if (event.target.closest?.('input,textarea,[contenteditable]')) return;
      if (event.key === ' ' && event.target.closest?.('button,a')) return;
      event.stopPropagation();
    }
  }, true);
  async function boot() {
    signedIn=await loadSession().catch(()=>false);
    updateSidebarBadges();
    if(!signedIn)return;
    await Promise.all([refreshIssues({keepSelection:false}),refreshNotifications()]).catch(e=>showToast(e.message,true));
    const requested=sessionStorage.getItem('jj-ticket-action');
    if(requested){
      sessionStorage.removeItem('jj-ticket-action');
      await activate(requested);
    }
    try {
      const rawWs = sessionStorage.getItem(WS_STATE_KEY);
      if (rawWs) {
        const ws = JSON.parse(rawWs);
        if (ws && ws.open && (!ws.ts || Date.now() - ws.ts < 180_000)) {
          await openWorkspace('detail', ws.number || null);
        }
      }
    } catch (_) {}
    setInterval(() => {
      if (document.hidden) return;
      refreshNotifications();
      if (!state.workspaceOpen) {
        api(`/api/v1/improvement-issues?viewer=${encodeURIComponent(state.user.name || '')}`)
          .then((d) => {
            if (d?.counts) {
              state.counts = d.counts;
              updateSidebarBadges();
            }
          })
          .catch(() => {});
      }
    }, 15_000);
  }

  if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', boot);
  } else {
    boot();
  }
})();
