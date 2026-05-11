import { useState, useEffect, useRef } from "react";

// ── Storage helpers ──
function storeSave(k, v) {
  try { localStorage.setItem(k, JSON.stringify(v)); } catch(e) {}
}
function storeLoad(k, fallback) {
  try {
    const r = localStorage.getItem(k);
    if (r) return JSON.parse(r);
    return fallback;
  } catch(e) { return fallback; }
}

const COLORS = {
  bg: "#0f1117", card: "#1a1d27", card2: "#22263a", border: "#2e3250",
  accent: "#f5a623", blue: "#4fc3f7", green: "#4ade80", red: "#f87171",
  purple: "#a78bfa", gray: "#8892b0", text: "#e8eaf6",
};

const DAYS = ["日","月","火","水","木","金","土"];

const ITEM_TYPES = {
  "塾の宿題":   { color: "#f5a623", icon: "📚", private: false },
  "学校の課題": { color: "#4fc3f7", icon: "🏫", private: false },
  "テスト勉強": { color: "#f87171", icon: "📝", private: false },
  "自習":       { color: "#a78bfa", icon: "📖", private: false },
  "単語テスト": { color: "#fb923c", icon: "🔤", private: false },
  "漢字テスト": { color: "#fb923c", icon: "✍️", private: false },
  "暗唱テスト": { color: "#fb923c", icon: "🗣", private: false },
  "定期テスト": { color: "#f87171", icon: "📋", private: false },
  "模試":       { color: "#a78bfa", icon: "📑", private: false },
  "行事":       { color: "#4ade80", icon: "🎊", private: false },
  "部活":       { color: "#8892b0", icon: "⚽", private: true  },
  "遊び":       { color: "#8892b0", icon: "🎮", private: true  },
  "その他":     { color: "#8892b0", icon: "📅", private: false },
};

const JUKU_COLORS = {
  "塾授業日": "#f5a623",
  "テスト期間": "#f87171",
  "勉強会": "#4fc3f7",
  "課題配信": "#a78bfa",
};

const SCORE_COLORS = ["#f5a623","#4fc3f7","#a78bfa","#4ade80","#f87171","#fb923c"];
const POINT_REASONS = ["タスク完了","宿題完了","テスト頑張った","目標達成","勉強時間達成","特別表彰"];
const REFLECT_QS = [
  "今週、自分でできたと思うことは？",
  "できなかった・後回しにしたことと、なぜそうなったか？",
  "来週、具体的に何を変えますか？",
  "遊びと勉強のバランスはどうでした？",
  "テストに向けて今一番足りないと感じることは？",
];

const TEACHER_PIN = "1234";

function todayStr() { return new Date().toISOString().slice(0,10); }
function addDays(s, n) { const d = new Date(s); d.setDate(d.getDate()+n); return d.toISOString().slice(0,10); }
function fmtDate(s) { const d = new Date(s); return `${d.getMonth()+1}/${d.getDate()}（${DAYS[d.getDay()]}）`; }
function fmtSec(s) {
  const h = Math.floor(s/3600), m = Math.floor((s%3600)/60), sc = s%60;
  return h > 0
    ? `${h}:${String(m).padStart(2,"0")}:${String(sc).padStart(2,"0")}`
    : `${String(m).padStart(2,"0")}:${String(sc).padStart(2,"0")}`;
}
function isPrivate(type) { return ITEM_TYPES[type] ? ITEM_TYPES[type].private : false; }

// ── UI atoms ──
function Card({ children, style }) {
  return (
    <div style={{ background: COLORS.card, border: `1px solid ${COLORS.border}`, borderRadius: 14,
      padding: "13px 15px", marginBottom: 9, ...style }}>
      {children}
    </div>
  );
}
function Input({ value, onChange, placeholder, type = "text", style }) {
  return (
    <input type={type} value={value} onChange={e => onChange(e.target.value)} placeholder={placeholder}
      style={{ background: COLORS.card2, border: `1px solid ${COLORS.border}`, borderRadius: 8,
        color: COLORS.text, padding: "9px 11px", fontSize: 13, outline: "none",
        width: "100%", boxSizing: "border-box", ...style }} />
  );
}
function Select({ value, onChange, children }) {
  return (
    <select value={value} onChange={e => onChange(e.target.value)}
      style={{ background: COLORS.card2, border: `1px solid ${COLORS.border}`, borderRadius: 8,
        color: COLORS.text, padding: "9px 11px", fontSize: 13, outline: "none",
        width: "100%", boxSizing: "border-box" }}>
      {children}
    </select>
  );
}
function Textarea({ value, onChange, placeholder, rows = 3 }) {
  return (
    <textarea value={value} onChange={e => onChange(e.target.value)} placeholder={placeholder} rows={rows}
      style={{ background: COLORS.card2, border: `1px solid ${COLORS.border}`, borderRadius: 8,
        color: COLORS.text, padding: "9px 11px", fontSize: 13, outline: "none",
        width: "100%", boxSizing: "border-box", resize: "vertical",
        fontFamily: "inherit", lineHeight: 1.6 }} />
  );
}
function Button({ onClick, children, color = COLORS.accent, disabled, style }) {
  const light = ["#f5a623","#4fc3f7","#4ade80"].includes(color);
  return (
    <button onClick={onClick} disabled={disabled}
      style={{ background: color, color: light ? "#0f1117" : "#fff", border: "none",
        borderRadius: 8, padding: "9px 18px", fontSize: 13, fontWeight: 700,
        cursor: disabled ? "not-allowed" : "pointer", opacity: disabled ? 0.5 : 1, ...style }}>
      {children}
    </button>
  );
}
function Ghost({ onClick, children, color = COLORS.gray }) {
  return (
    <button onClick={onClick} style={{ background: "transparent", color, border: `1px solid ${color}55`,
      borderRadius: 8, padding: "8px 14px", fontSize: 12, fontWeight: 600, cursor: "pointer" }}>
      {children}
    </button>
  );
}
function Badge({ color, children }) {
  return (
    <span style={{ background: color+"22", color, border: `1px solid ${color}44`,
      borderRadius: 6, padding: "2px 7px", fontSize: 11, fontWeight: 700, whiteSpace: "nowrap" }}>
      {children}
    </span>
  );
}
function SectionLabel({ children, color = COLORS.gray }) {
  return (
    <div style={{ color, fontSize: 11, fontWeight: 700, letterSpacing: .8,
      textTransform: "uppercase", margin: "14px 0 7px" }}>
      {children}
    </div>
  );
}
function ViewToggle({ value, onChange }) {
  return (
    <div style={{ display: "flex", background: COLORS.card2, borderRadius: 8, padding: 2, gap: 1 }}>
      {[["list","リスト"],["vertical","バーチカル"]].map(([k,l]) => (
        <button key={k} onClick={() => onChange(k)}
          style={{ padding: "5px 10px", borderRadius: 6, border: "none", fontSize: 11,
            fontWeight: 700, cursor: "pointer",
            background: value === k ? COLORS.card : "transparent",
            color: value === k ? COLORS.accent : COLORS.gray }}>
          {l}
        </button>
      ))}
    </div>
  );
}

// ── Student Select Screen ──
function StudentSelect({ students, onSelect, onAdd }) {
  const [newName, setNewName] = useState("");
  return (
    <div style={{ minHeight: "100vh", background: COLORS.bg, display: "flex", flexDirection: "column",
      alignItems: "center", justifyContent: "center", padding: 24 }}>
      <div style={{ width: 52, height: 52, borderRadius: 14, background: COLORS.accent,
        display: "flex", alignItems: "center", justifyContent: "center", fontSize: 28, marginBottom: 16 }}>📖</div>
      <div style={{ fontWeight: 800, fontSize: 22, color: COLORS.text, marginBottom: 4 }}>StudyPlanner</div>
      <div style={{ color: COLORS.gray, fontSize: 13, marginBottom: 32 }}>だれのデータを開きますか？</div>

      {students.length > 0 && (
        <div style={{ width: "100%", maxWidth: 340, marginBottom: 20 }}>
          {students.map(s => (
            <button key={s.id} onClick={() => onSelect(s)}
              style={{ width: "100%", background: COLORS.card, border: `1px solid ${COLORS.border}`,
                borderRadius: 12, padding: "14px 18px", marginBottom: 8, cursor: "pointer",
                display: "flex", alignItems: "center", gap: 12, textAlign: "left" }}>
              <div style={{ width: 36, height: 36, borderRadius: 10, background: COLORS.blue+"33",
                display: "flex", alignItems: "center", justifyContent: "center", fontSize: 18 }}>👤</div>
              <div>
                <div style={{ color: COLORS.text, fontWeight: 700, fontSize: 15 }}>{s.name}</div>
                <div style={{ color: COLORS.gray, fontSize: 11, marginTop: 2 }}>タップして開く</div>
              </div>
            </button>
          ))}
        </div>
      )}

      <div style={{ width: "100%", maxWidth: 340, background: COLORS.card,
        border: `1px solid ${COLORS.border}`, borderRadius: 14, padding: 16 }}>
        <div style={{ color: COLORS.accent, fontWeight: 700, fontSize: 13, marginBottom: 10 }}>
          ＋ 新しく追加
        </div>
        <Input value={newName} onChange={setNewName} placeholder="名前を入力（例：田中 太郎）"/>
        <Button onClick={() => { if (newName.trim()) { onAdd(newName.trim()); setNewName(""); }}}
          style={{ width: "100%", marginTop: 10 }} disabled={!newName.trim()}>
          追加して開く
        </Button>
      </div>
      <div style={{ color: COLORS.gray, fontSize: 11, marginTop: 20, textAlign: "center" }}>
        📌 先生モードへの切り替えはアプリ右上から
      </div>
    </div>
  );
}

// ── Mode Switch Modal ──
function ModeSwitchModal({ currentMode, onSelect, onClose }) {
  const [pin, setPin] = useState("");
  const [pinError, setPinError] = useState(false);
  const [showPinInput, setShowPinInput] = useState(false);

  function tryTeacher() {
    if (pin === TEACHER_PIN) { onSelect("teacher"); onClose(); }
    else { setPinError(true); setTimeout(() => setPinError(false), 1500); }
  }

  return (
    <div style={{ position: "fixed", inset: 0, background: "#000a", zIndex: 100,
      display: "flex", alignItems: "flex-end", justifyContent: "center" }}
      onClick={onClose}>
      <div style={{ background: COLORS.card, borderRadius: "20px 20px 0 0", padding: 20,
        width: "100%", maxWidth: 480 }} onClick={e => e.stopPropagation()}>
        <div style={{ color: COLORS.gray, fontSize: 12, fontWeight: 700, marginBottom: 14, textAlign: "center" }}>
          モードを切り替える
        </div>
        {[
          { mode: "student", label: "👤 生徒モード", color: COLORS.blue, desc: "自分の学習を管理" },
          { mode: "parent",  label: "👨‍👩‍👧 保護者モード", color: COLORS.purple, desc: "お子さんの学習状況を確認" },
        ].map(({ mode, label, color, desc }) => (
          <button key={mode} onClick={() => { onSelect(mode); onClose(); }}
            style={{ width: "100%", background: currentMode === mode ? color+"22" : COLORS.card2,
              border: `1.5px solid ${currentMode === mode ? color : COLORS.border}`,
              borderRadius: 12, padding: "13px 16px", marginBottom: 8, cursor: "pointer",
              display: "flex", alignItems: "center", gap: 10, textAlign: "left" }}>
            <div style={{ color, fontSize: 14, fontWeight: 700 }}>{label}</div>
            {currentMode === mode && <Badge color={color}>現在</Badge>}
            <div style={{ color: COLORS.gray, fontSize: 11, marginLeft: "auto" }}>{desc}</div>
          </button>
        ))}

        {!showPinInput ? (
          <button onClick={() => setShowPinInput(true)}
            style={{ width: "100%", background: currentMode === "teacher" ? COLORS.red+"22" : COLORS.card2,
              border: `1.5px solid ${currentMode === "teacher" ? COLORS.red : COLORS.border}`,
              borderRadius: 12, padding: "13px 16px", marginBottom: 8, cursor: "pointer",
              display: "flex", alignItems: "center", gap: 10, textAlign: "left" }}>
            <div style={{ color: COLORS.red, fontSize: 14, fontWeight: 700 }}>📋 先生モード</div>
            {currentMode === "teacher" && <Badge color={COLORS.red}>現在</Badge>}
            <div style={{ color: COLORS.gray, fontSize: 11, marginLeft: "auto" }}>PINが必要</div>
          </button>
        ) : (
          <div style={{ background: COLORS.card2, border: `1.5px solid ${COLORS.red}`, borderRadius: 12, padding: 14, marginBottom: 8 }}>
            <div style={{ color: COLORS.red, fontWeight: 700, fontSize: 13, marginBottom: 10 }}>
              📋 先生モード（PIN: {TEACHER_PIN}）
            </div>
            <div style={{ display: "flex", gap: 8 }}>
              <Input value={pin} onChange={v => { setPin(v); setPinError(false); }}
                placeholder="PINを入力" type="password"
                style={{ border: pinError ? `1px solid ${COLORS.red}` : undefined }}/>
              <Button onClick={tryTeacher} color={COLORS.red}>入る</Button>
            </div>
            {pinError && <div style={{ color: COLORS.red, fontSize: 12, marginTop: 6 }}>PINが違います</div>}
          </div>
        )}
        <Ghost onClick={onClose} style={{ width: "100%" }} color={COLORS.gray}>キャンセル</Ghost>
      </div>
    </div>
  );
}

// ── Vertical Timeline ──
const HOUR_H = 72, START_H = 5, END_H = 24, TIME_W = 46;

function timeToTop(t) {
  const [h, m] = t.split(":").map(Number);
  return ((h * 60 + m) - START_H * 60) * (HOUR_H / 60);
}
function timeToDur(s, e) {
  const [sh, sm] = s.split(":").map(Number);
  const [eh, em] = e.split(":").map(Number);
  return Math.max(((eh * 60 + em) - (sh * 60 + sm)) * (HOUR_H / 60), 30);
}
function layoutBlocks(blocks) {
  const sorted = [...blocks].sort((a, b) => a.top - b.top);
  const cols = [];
  sorted.forEach(b => {
    let placed = false;
    for (let i = 0; i < cols.length; i++) {
      const last = cols[i][cols[i].length - 1];
      if (last.top + last.h <= b.top + 2) { cols[i].push(b); b._col = i; placed = true; break; }
    }
    if (!placed) { cols.push([b]); b._col = cols.length - 1; }
  });
  const n = cols.length || 1;
  return sorted.map(b => ({ ...b, _n: n }));
}

function VerticalTimeline({ items = [], jukuItems = [], date, setItems, readOnly = false, onAddItem }) {
  const scrollRef = useRef(null);
  const [addAt, setAddAt] = useState(null);
  const now = new Date();
  const isToday = date === todayStr();
  const nowMin = now.getHours() * 60 + now.getMinutes();
  const nowTop = (nowMin - START_H * 60) * (HOUR_H / 60);

  useEffect(() => {
    if (scrollRef.current) {
      scrollRef.current.scrollTop = isToday ? Math.max(0, nowTop - 120) : 0;
    }
  }, [date]);

  const selfBlocks = items.filter(it => it.date === date && it.startTime).map(it => ({
    ...it, _src: "self",
    col: ITEM_TYPES[it.type] ? ITEM_TYPES[it.type].color : COLORS.accent,
    top: timeToTop(it.startTime),
    h: it.endTime ? timeToDur(it.startTime, it.endTime) : HOUR_H,
  }));
  const jukuBlocks = jukuItems.filter(j => j.date === date && j.startTime).map(j => ({
    ...j, _src: "juku",
    col: JUKU_COLORS[j.jukuType] || COLORS.accent,
    top: timeToTop(j.startTime),
    h: j.endTime ? timeToDur(j.startTime, j.endTime) : HOUR_H,
  }));
  const allBlocks = layoutBlocks([...selfBlocks, ...jukuBlocks]);
  const hours = Array.from({ length: END_H - START_H + 1 }, (_, i) => START_H + i);
  const totalH = (END_H - START_H) * HOUR_H;

  // ✅ FIX: use scrollRef rect + scrollTop for accurate tap position
  function handleAreaClick(e) {
    if (readOnly || addAt) return;
    const rect = scrollRef.current.getBoundingClientRect();
    const y = e.clientY - rect.top + scrollRef.current.scrollTop;
    const totalMin = y / (HOUR_H / 60) + START_H * 60;
    const h = Math.floor(totalMin / 60);
    const m = Math.round((totalMin % 60) / 15) * 15;
    const hClamped = Math.min(h, 23);
    const mFinal = m >= 60 ? 0 : m;
    const hFinal = m >= 60 ? Math.min(hClamped + 1, 23) : hClamped;
    setAddAt(`${String(hFinal).padStart(2,"0")}:${String(mFinal).padStart(2,"0")}`);
  }

  function toggleItem(id) {
    if (setItems) setItems(prev => prev.map(it => it.id === id ? { ...it, done: !it.done } : it));
  }
  function deleteItem(id) {
    if (setItems) setItems(prev => prev.filter(it => it.id !== id));
  }

  return (
    <div>
      <div ref={scrollRef} style={{ height: "calc(100vh - 280px)", overflowY: "auto",
        position: "relative", borderRadius: 12, border: `1px solid ${COLORS.border}`, background: COLORS.card }}>
        <div style={{ position: "relative", height: totalH + HOUR_H, paddingLeft: TIME_W }}
          onClick={handleAreaClick}>

          {hours.map(h => {
            const top = (h - START_H) * HOUR_H;
            return (
              <div key={h} style={{ position: "absolute", top, left: 0, right: 0, pointerEvents: "none" }}>
                <div style={{ position: "absolute", left: 0, width: TIME_W, top: -8,
                  display: "flex", alignItems: "center", justifyContent: "flex-end", paddingRight: 8 }}>
                  <span style={{ color: COLORS.gray, fontSize: 10, fontWeight: 600 }}>{String(h).padStart(2,"0")}:00</span>
                </div>
                <div style={{ position: "absolute", left: TIME_W, right: 0, top: 0, height: 1, background: COLORS.border+"99" }}/>
                <div style={{ position: "absolute", left: TIME_W, right: 0, top: HOUR_H/2, height: 1, background: COLORS.border+"33" }}/>
                <div style={{ position: "absolute", left: 0, width: TIME_W, top: HOUR_H/2-7,
                  display: "flex", alignItems: "center", justifyContent: "flex-end", paddingRight: 8 }}>
                  <span style={{ color: COLORS.gray, fontSize: 9, opacity: .4 }}>{String(h).padStart(2,"0")}:30</span>
                </div>
              </div>
            );
          })}

          {isToday && nowTop >= 0 && nowTop <= totalH && (
            <div style={{ position: "absolute", top: nowTop, left: TIME_W, right: 0,
              display: "flex", alignItems: "center", zIndex: 8, pointerEvents: "none" }}>
              <div style={{ width: 8, height: 8, borderRadius: "50%", background: COLORS.red,
                marginLeft: -4, flexShrink: 0, boxShadow: `0 0 0 3px ${COLORS.red}33` }}/>
              <div style={{ flex: 1, height: 2, background: COLORS.red, opacity: .8 }}/>
              <span style={{ color: COLORS.red, fontSize: 10, fontWeight: 700, paddingRight: 6,
                background: COLORS.card, paddingLeft: 4 }}>
                {String(now.getHours()).padStart(2,"0")}:{String(now.getMinutes()).padStart(2,"0")}
              </span>
            </div>
          )}

          {allBlocks.map((b, i) => {
            const cw = 1 / b._n, cl = b._col * cw;
            const isPast = isToday && (b.endTime ? b.top + b.h < nowTop : b.top < nowTop);
            const isCur = isToday && b.top <= nowTop && b.top + b.h >= nowTop;
            return (
              <div key={String(b.id) + "-" + i} onClick={e => e.stopPropagation()}
                style={{ position: "absolute", top: b.top + 1,
                  left: `calc(${TIME_W}px + (100% - ${TIME_W}px) * ${cl})`,
                  width: `calc((100% - ${TIME_W}px) * ${cw} - 3px)`,
                  height: b.h - 2,
                  background: b.col + (isPast ? "18" : "28"),
                  border: `1.5px solid ${b.col}${isPast ? "55" : "cc"}`,
                  borderLeft: `3px solid ${b.col}`,
                  borderRadius: 8, padding: "4px 7px", overflow: "hidden", zIndex: 5,
                  opacity: isPast ? 0.5 : 1,
                  boxShadow: isCur ? `0 0 0 2px ${b.col}55` : "none" }}>
                <div style={{ display: "flex", justifyContent: "space-between", alignItems: "flex-start", gap: 4 }}>
                  <div style={{ flex: 1, minWidth: 0 }}>
                    {isCur && <div style={{ color: b.col, fontSize: 9, fontWeight: 700, marginBottom: 1 }}>▶ 実施中</div>}
                    <div style={{ color: COLORS.text, fontWeight: 700, fontSize: 12,
                      overflow: "hidden", textOverflow: "ellipsis", whiteSpace: b.h > 40 ? "normal" : "nowrap" }}>
                      {b.title}
                    </div>
                    {b.h > 34 && (
                      <div style={{ color: b.col, fontSize: 10, marginTop: 1 }}>
                        {b.startTime}{b.endTime ? `〜${b.endTime}` : ""}
                      </div>
                    )}
                  </div>
                  {!readOnly && b._src === "self" && (
                    <div style={{ display: "flex", flexDirection: "column", gap: 2, flexShrink: 0 }}>
                      <button onClick={() => toggleItem(b.id)} style={{ width: 18, height: 18, borderRadius: 4,
                        background: b.done ? COLORS.green : "transparent",
                        border: b.done ? "none" : `1px solid ${COLORS.border}`,
                        cursor: "pointer", display: "flex", alignItems: "center", justifyContent: "center" }}>
                        {b.done && <span style={{ color: "#fff", fontSize: 10 }}>✓</span>}
                      </button>
                      <button onClick={() => deleteItem(b.id)} style={{ background: "none", border: "none",
                        cursor: "pointer", padding: 0, opacity: .6, color: COLORS.gray, fontSize: 11 }}>✕</button>
                    </div>
                  )}
                </div>
              </div>
            );
          })}

          {allBlocks.length === 0 && (
            <div style={{ position: "absolute", top: "40%", left: TIME_W, right: 0,
              textAlign: "center", color: COLORS.gray, fontSize: 13, pointerEvents: "none" }}>
              {readOnly ? "時間指定の予定がありません" : "タップして予定を追加"}
            </div>
          )}
        </div>
      </div>

      {!readOnly && (
        <div style={{ color: COLORS.gray, fontSize: 11, textAlign: "center", marginTop: 5 }}>
          タイムラインをタップ → その時刻で予定を追加
        </div>
      )}

      {addAt && !readOnly && (
        <ItemForm
          onAdd={it => { if (onAddItem) onAddItem(it); setAddAt(null); }}
          onCancel={() => setAddAt(null)}
          defaultDate={date}
          defaultStart={addAt}
        />
      )}
    </div>
  );
}

// ── Item Form (Enhanced) ──
const DETAIL_TYPES = ["塾の宿題", "学校の課題", "テスト勉強", "自習"];

function ItemForm({ onAdd, onAddMultiple, onCancel, accentColor = COLORS.accent, defaultDate, defaultStart = "" }) {
  const [title, setTitle] = useState("");
  const [type, setType] = useState("塾の宿題");
  const [subject, setSubject] = useState("");
  const [date, setDate] = useState(defaultDate || todayStr());
  const [due, setDue] = useState("");
  const [startTime, setStart] = useState(defaultStart);
  const [endTime, setEnd] = useState("");
  const [pages, setPages] = useState("");
  const [memo, setMemo] = useState("");
  const [textbook, setTextbook] = useState("");
  const [multiMode, setMultiMode] = useState(false);
  const [sessions, setSessions] = useState([]);
  const [aiLoading, setAiLoading] = useState(false);
  const [minsPerSession, setMinsPerSession] = useState("60");

  const isDetail = DETAIL_TYPES.includes(type);

  function addSession() {
    setSessions(p => [...p, { id: Date.now(), date: defaultDate||todayStr(), startTime:"", endTime:"", pages:"", note:"" }]);
  }
  function updSession(id, field, val) { setSessions(p => p.map(s => s.id===id ? {...s,[field]:val} : s)); }
  function delSession(id) { setSessions(p => p.filter(s => s.id!==id)); }

  async function getAI() {
    if (!title || !due) { alert("タイトルと期限を入力してください"); return; }
    setAiLoading(true);
    try {
      const today = todayStr();
      const daysLeft = Math.ceil((new Date(due) - new Date(today)) / 86400000);
      const prompt = `課題: ${title}\n科目: ${subject||"未指定"}\nテキスト: ${textbook||"未指定"}\nページ/内容: ${pages||"未指定"}\n期限: ${due}（今日から${daysLeft}日）\n1回の時間: ${minsPerSession}分\n\n期限2日前までに終わる無理のない日割りプランをJSONのみで返してください:\n[{"date":"YYYY-MM-DD","startTime":"HH:MM","endTime":"HH:MM","pages":"p.X〜Y","note":"メモ"}]`;
      const res = await fetch("https://api.anthropic.com/v1/messages", {
        method:"POST", headers:{"Content-Type":"application/json"},
        body: JSON.stringify({ model:"claude-sonnet-4-20250514", max_tokens:800,
          messages:[{role:"user", content:prompt}] })
      });
      const d = await res.json();
      const raw = d.content?.[0]?.text||"[]";
      const suggested = JSON.parse(raw.replace(/```json|```/g,"").trim());
      setSessions(suggested.map((s,i) => ({id:Date.now()+i,...s})));
    } catch(e) { alert("AI提案に失敗しました。手動で入力してください。"); }
    setAiLoading(false);
  }

  function submit() {
    if (!title.trim()) return;
    if (multiMode && sessions.length > 0) {
      const base = { title, type, subject, textbook, due, done:false };
      const arr = sessions.map(s => ({
        id: Date.now()+Math.random(), ...base,
        date:s.date, startTime:s.startTime, endTime:s.endTime,
        pages:s.pages||pages, memo:s.note||memo
      }));
      if (onAddMultiple) onAddMultiple(arr);
      else arr.forEach(it => onAdd(it));
    } else {
      onAdd({ id:Date.now(), title, type, subject, textbook, date, due, startTime, endTime, pages, memo, done:false });
    }
  }

  return (
    <Card style={{ background:COLORS.card2, border:`1px solid ${accentColor}44`, marginTop:8 }}>
      <div style={{ display:"flex", justifyContent:"space-between", alignItems:"center", marginBottom:10 }}>
        <div style={{ color:accentColor, fontSize:13, fontWeight:700 }}>やること・予定を追加</div>
        {isDetail && (
          <button onClick={() => setMultiMode(m=>!m)}
            style={{ fontSize:11, padding:"3px 8px", borderRadius:6, cursor:"pointer",
              background: multiMode ? COLORS.blue+"22":"transparent",
              border:`1px solid ${multiMode?COLORS.blue:COLORS.border}`,
              color: multiMode?COLORS.blue:COLORS.gray, fontWeight:700 }}>
            {multiMode ? "📅 複数日ON":"📅 複数日に分ける"}
          </button>
        )}
      </div>
      <div style={{ display:"flex", flexDirection:"column", gap:8 }}>
        <Input value={title} onChange={setTitle} placeholder="タイトル（例：数学ワーク）"/>
        <div style={{ display:"grid", gridTemplateColumns:"1fr 1fr", gap:8 }}>
          <Select value={type} onChange={v => { setType(v); if (!DETAIL_TYPES.includes(v)) setMultiMode(false); }}>
            {Object.keys(ITEM_TYPES).map(k => <option key={k}>{k}</option>)}
          </Select>
          <Input value={subject} onChange={setSubject} placeholder="科目"/>
        </div>
        {isPrivate(type) && (
          <div style={{ background:"#1a2030", borderRadius:8, padding:"6px 10px", color:COLORS.gray, fontSize:11 }}>
            🔒 塾・保護者には共有されません
          </div>
        )}
        {isDetail && (
          <>
            <div style={{ display:"grid", gridTemplateColumns:"1fr 1fr", gap:8 }}>
              <Input value={textbook} onChange={setTextbook} placeholder="テキスト名（例：数学ワーク）"/>
              <Input value={pages} onChange={setPages} placeholder="ページ（例：p.45〜68）"/>
            </div>
            <div>
              <div style={{ color:COLORS.gray, fontSize:11, marginBottom:3 }}>提出期限 / 最終期限</div>
              <Input type="date" value={due} onChange={setDue}/>
            </div>
          </>
        )}

        {/* シングルモード */}
        {!multiMode && (
          <>
            {!isDetail && (
              <div style={{ display:"grid", gridTemplateColumns:"1fr 1fr", gap:8 }}>
                <div>
                  <div style={{ color:COLORS.gray, fontSize:11, marginBottom:3 }}>日付</div>
                  <Input type="date" value={date} onChange={setDate}/>
                </div>
                <div>
                  <div style={{ color:COLORS.gray, fontSize:11, marginBottom:3 }}>提出期限</div>
                  <Input type="date" value={due} onChange={setDue}/>
                </div>
              </div>
            )}
            {isDetail && (
              <div>
                <div style={{ color:COLORS.gray, fontSize:11, marginBottom:3 }}>実施日</div>
                <Input type="date" value={date} onChange={setDate}/>
              </div>
            )}
            <div style={{ display:"grid", gridTemplateColumns:"1fr 1fr", gap:8 }}>
              <div>
                <div style={{ color:COLORS.gray, fontSize:11, marginBottom:3 }}>⏰ 開始時刻</div>
                <Input type="time" value={startTime} onChange={setStart}/>
              </div>
              <div>
                <div style={{ color:COLORS.gray, fontSize:11, marginBottom:3 }}>終了時刻</div>
                <Input type="time" value={endTime} onChange={setEnd}/>
              </div>
            </div>
            {!isDetail && <Input value={pages} onChange={setPages} placeholder="ページ数"/>}
            <Input value={memo} onChange={setMemo} placeholder="メモ"/>
          </>
        )}

        {/* 複数日モード */}
        {multiMode && (
          <div>
            <div style={{ display:"grid", gridTemplateColumns:"1fr 1fr", gap:8, marginBottom:8 }}>
              <div>
                <div style={{ color:COLORS.gray, fontSize:11, marginBottom:3 }}>1回の目安（分）</div>
                <Input type="number" value={minsPerSession} onChange={setMinsPerSession} placeholder="60"/>
              </div>
              <div style={{ display:"flex", alignItems:"flex-end" }}>
                <Button onClick={getAI} color={COLORS.blue} disabled={aiLoading} style={{ width:"100%", fontSize:12 }}>
                  {aiLoading?"提案中...":"🤖 AI日割り提案"}
                </Button>
              </div>
            </div>
            {aiLoading && (
              <div style={{ color:COLORS.blue, fontSize:12, textAlign:"center", padding:"10px 0",
                background:COLORS.card, borderRadius:8, marginBottom:8 }}>
                AIがスケジュールを計算中...
              </div>
            )}
            {sessions.length===0 && !aiLoading && (
              <div style={{ color:COLORS.gray, fontSize:12, textAlign:"center", padding:"10px 0",
                background:COLORS.card, borderRadius:8, marginBottom:8 }}>
                期限・テキスト・ページを入力してAI提案、または手動で追加
              </div>
            )}
            {sessions.map((s,i) => (
              <div key={s.id} style={{ background:COLORS.card, borderRadius:10, padding:"10px 12px",
                marginBottom:6, border:`1px solid ${COLORS.blue}33` }}>
                <div style={{ display:"flex", justifyContent:"space-between", alignItems:"center", marginBottom:6 }}>
                  <div style={{ color:COLORS.blue, fontSize:12, fontWeight:700 }}>Day {i+1}</div>
                  <button onClick={() => delSession(s.id)}
                    style={{ background:"none", border:"none", cursor:"pointer", color:COLORS.gray, fontSize:13 }}>✕</button>
                </div>
                <div style={{ display:"grid", gridTemplateColumns:"1fr 1fr 1fr", gap:5, marginBottom:5 }}>
                  <div>
                    <div style={{ color:COLORS.gray, fontSize:10, marginBottom:2 }}>日付</div>
                    <Input type="date" value={s.date} onChange={v => updSession(s.id,"date",v)}/>
                  </div>
                  <div>
                    <div style={{ color:COLORS.gray, fontSize:10, marginBottom:2 }}>開始</div>
                    <Input type="time" value={s.startTime} onChange={v => updSession(s.id,"startTime",v)}/>
                  </div>
                  <div>
                    <div style={{ color:COLORS.gray, fontSize:10, marginBottom:2 }}>終了</div>
                    <Input type="time" value={s.endTime} onChange={v => updSession(s.id,"endTime",v)}/>
                  </div>
                </div>
                <div style={{ display:"grid", gridTemplateColumns:"1fr 1fr", gap:5 }}>
                  <Input value={s.pages} onChange={v => updSession(s.id,"pages",v)} placeholder="ページ（p.1〜10）"/>
                  <Input value={s.note} onChange={v => updSession(s.id,"note",v)} placeholder="メモ"/>
                </div>
              </div>
            ))}
            <button onClick={addSession} style={{ width:"100%", padding:"8px",
              background:"transparent", border:`1px dashed ${COLORS.border}`, borderRadius:8,
              color:COLORS.gray, fontSize:12, cursor:"pointer", marginBottom:8 }}>
              ＋ セッションを手動追加
            </button>
          </div>
        )}

        <div style={{ display:"flex", gap:8 }}>
          <Button onClick={submit} color={accentColor} style={{ flex:1 }}
            disabled={multiMode && sessions.length===0}>
            {multiMode ? `${sessions.length}件まとめて追加` : "追加"}
          </Button>
          <Ghost onClick={onCancel}>キャンセル</Ghost>
        </div>
      </div>
    </Card>
  );
}

// ── Points Panel ──
function PointsPanel({ points = [], onAward, giverRole, compact = false }) {
  const [showForm, setShowForm] = useState(false);
  const [amt, setAmt] = useState("10");
  const [reason, setReason] = useState("");
  const [custom, setCustom] = useState("");

  const total = points.reduce((s, p) => s + p.amount, 0);
  const jukuPts = points.filter(p => p.role === "塾").reduce((s, p) => s + p.amount, 0);
  const parentPts = points.filter(p => p.role === "保護者").reduce((s, p) => s + p.amount, 0);

  function award() {
    const r = reason || custom;
    if (!r || !amt) return;
    const n = parseInt(amt);
    if (isNaN(n)) return;
    onAward(n, r, giverRole);
    setAmt("10"); setReason(""); setCustom(""); setShowForm(false);
  }

  if (compact) {
    return (
      <div style={{ background: "linear-gradient(135deg,#1a1500,#0d1a0d)",
        border: `1px solid ${COLORS.accent}55`, borderRadius: 14, padding: "12px 16px", marginBottom: 12 }}>
        <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center" }}>
          <div>
            <div style={{ color: COLORS.gray, fontSize: 11, fontWeight: 700 }}>⭐ 累計ポイント</div>
            <div style={{ color: COLORS.accent, fontSize: 32, fontWeight: 800, lineHeight: 1.2 }}>
              {total}<span style={{ fontSize: 14, marginLeft: 3 }}>pt</span>
            </div>
            <div style={{ display: "flex", gap: 10, marginTop: 3 }}>
              <span style={{ color: COLORS.gray, fontSize: 11 }}>塾:{jukuPts}pt</span>
              <span style={{ color: COLORS.gray, fontSize: 11 }}>保護者:{parentPts}pt</span>
            </div>
          </div>
          <div>
            {[...points].reverse().slice(0, 3).map((p, i) => (
              <div key={i} style={{ color: COLORS.gray, fontSize: 11, marginBottom: 2, textAlign: "right" }}>
                <span style={{ color: COLORS.accent, fontWeight: 700 }}>+{p.amount}pt</span> {p.reason}
              </div>
            ))}
          </div>
        </div>
      </div>
    );
  }

  return (
    <div>
      <div style={{ background: "linear-gradient(135deg,#1a1500,#0d1a0d)",
        border: `1px solid ${COLORS.accent}55`, borderRadius: 14, padding: "16px", marginBottom: 12 }}>
        <div style={{ display: "flex", justifyContent: "space-between", alignItems: "flex-start", marginBottom: 12 }}>
          <div>
            <div style={{ color: COLORS.gray, fontSize: 11, fontWeight: 700, marginBottom: 4 }}>⭐ 累計ポイント</div>
            <div style={{ color: COLORS.accent, fontSize: 42, fontWeight: 800, lineHeight: 1 }}>
              {total}<span style={{ fontSize: 16, marginLeft: 4 }}>pt</span>
            </div>
            <div style={{ display: "flex", gap: 12, marginTop: 8 }}>
              <div>
                <div style={{ color: COLORS.red, fontWeight: 700, fontSize: 16 }}>{jukuPts}pt</div>
                <div style={{ color: COLORS.gray, fontSize: 10 }}>塾より</div>
              </div>
              <div>
                <div style={{ color: COLORS.purple, fontWeight: 700, fontSize: 16 }}>{parentPts}pt</div>
                <div style={{ color: COLORS.gray, fontSize: 10 }}>保護者より</div>
              </div>
            </div>
          </div>
          <div style={{ fontSize: 40, opacity: .2 }}>⭐</div>
        </div>
        {giverRole && !showForm && (
          <button onClick={() => setShowForm(true)} style={{ width: "100%", padding: "9px",
            background: "transparent", border: `1px dashed ${COLORS.accent}55`, borderRadius: 10,
            color: COLORS.accent, fontSize: 13, fontWeight: 700, cursor: "pointer" }}>
            ⭐ ポイントを贈る
          </button>
        )}
        {giverRole && showForm && (
          <div style={{ borderTop: `1px solid ${COLORS.border}`, paddingTop: 12 }}>
            <div style={{ color: giverRole === "塾" ? COLORS.accent : COLORS.purple,
              fontSize: 12, fontWeight: 700, marginBottom: 8 }}>
              {giverRole === "塾" ? "📋 塾から" : "👨‍👩‍👧 保護者から"}ポイントを贈る
            </div>
            <div style={{ display: "flex", flexDirection: "column", gap: 8 }}>
              <div style={{ display: "flex", gap: 6, flexWrap: "wrap" }}>
                {["5","10","20","50","100"].map(v => (
                  <button key={v} onClick={() => setAmt(v)} style={{ padding: "5px 12px", borderRadius: 8,
                    fontSize: 13, fontWeight: 700, cursor: "pointer",
                    border: `1px solid ${amt === v ? COLORS.accent : COLORS.border}`,
                    background: amt === v ? COLORS.accent+"22" : "transparent",
                    color: amt === v ? COLORS.accent : COLORS.gray }}>
                    {v}pt
                  </button>
                ))}
                <Input value={amt} onChange={setAmt} placeholder="任意" type="number" style={{ width: 70 }}/>
              </div>
              <div>
                <div style={{ color: COLORS.gray, fontSize: 11, marginBottom: 5 }}>理由を選ぶ</div>
                <div style={{ display: "flex", gap: 5, flexWrap: "wrap", marginBottom: 7 }}>
                  {POINT_REASONS.map(r => (
                    <button key={r} onClick={() => { setReason(r); setCustom(""); }}
                      style={{ padding: "4px 10px", borderRadius: 99, fontSize: 11, cursor: "pointer",
                        border: `1px solid ${reason === r ? COLORS.accent : COLORS.border}`,
                        background: reason === r ? COLORS.accent+"22" : "transparent",
                        color: reason === r ? COLORS.accent : COLORS.gray }}>
                      {r}
                    </button>
                  ))}
                </div>
                <Input value={custom} onChange={v => { setCustom(v); if (v) setReason(""); }}
                  placeholder="自由記入（例：今週よく頑張ったね！）"/>
              </div>
              <div style={{ display: "flex", gap: 8 }}>
                <Button onClick={award} color={giverRole === "塾" ? COLORS.accent : COLORS.purple} style={{ flex: 1 }}>
                  ⭐ 贈る
                </Button>
                <Ghost onClick={() => setShowForm(false)}>キャンセル</Ghost>
              </div>
            </div>
          </div>
        )}
      </div>
      {points.length > 0 && (
        <div>
          <SectionLabel>ポイント履歴</SectionLabel>
          {[...points].reverse().slice(0, 10).map((p, i) => (
            <div key={i} style={{ display: "flex", justifyContent: "space-between", alignItems: "center",
              padding: "7px 12px", background: COLORS.card, border: `1px solid ${COLORS.border}`,
              borderRadius: 10, marginBottom: 6 }}>
              <div style={{ display: "flex", gap: 8, alignItems: "center" }}>
                <Badge color={p.role === "塾" ? COLORS.red : COLORS.purple}>{p.role}</Badge>
                <span style={{ color: COLORS.text, fontSize: 13 }}>{p.reason}</span>
              </div>
              <div style={{ display: "flex", gap: 8, alignItems: "center" }}>
                <span style={{ color: COLORS.accent, fontWeight: 800, fontSize: 15 }}>+{p.amount}pt</span>
                <span style={{ color: COLORS.gray, fontSize: 11 }}>{p.date}</span>
              </div>
            </div>
          ))}
        </div>
      )}
    </div>
  );
}

// ══ TODAY TAB ══
function TodayTab({ items, setItems, jukuItems, lessons, setLessons, jukuLogs, setJukuLogs, points, testPlans }) {
  const today = new Date();
  const t = todayStr();
  const nowStr = `${String(today.getHours()).padStart(2,"0")}:${String(today.getMinutes()).padStart(2,"0")}`;
  const [viewMode, setViewMode] = useState("vertical");
  const [showItemForm, setShowItemForm] = useState(false);
  const [showLessonForm, setShowLessonForm] = useState(false);
  const [showJukuForm, setShowJukuForm] = useState(false);
  const [lf, setLf] = useState({ subject:"", unit:"", tbPages:"", content:"", wkPages:"" });
  const [jf, setJf] = useState({ subject:"", studied:"", understood:"", unclear:"" });

  const todayAll = items.filter(it => it.date === t || (it.due === t && !it.date));
  const todayJuku = jukuItems.filter(j => j.date === t);
  const withTime = todayAll.filter(it => it.startTime).sort((a,b) => a.startTime.localeCompare(b.startTime));
  const noTime = todayAll.filter(it => !it.startTime);
  const pending = noTime.filter(it => !it.done && !isPrivate(it.type));
  const done = noTime.filter(it => it.done && !isPrivate(it.type));
  const priv = noTime.filter(it => isPrivate(it.type));
  const todayLessons = lessons.filter(l => l.date === t);
  const todayJLogs = jukuLogs.filter(j => j.date === t);
  const totalPts = points.reduce((s, p) => s + p.amount, 0);

  // テスト対策 - 近いテストのやることを今日タブに表示
  const upcomingTests = (testPlans || []).filter(tp => tp.date >= t && tp.date <= addDays(t, 14));

  const warnings = items.filter(it => {
    if (it.done || isPrivate(it.type) || !it.due) return false;
    const d = (new Date(it.due) - today) / 86400000;
    return d >= 0 && d <= 5;
  }).sort((a,b) => new Date(a.due) - new Date(b.due));

  function toggle(id) { setItems(p => p.map(it => it.id === id ? {...it, done: !it.done} : it)); }
  function remove(id) { setItems(p => p.filter(it => it.id !== id)); }
  function addLesson() {
    if (!lf.subject) return;
    setLessons(p => [...p, {...lf, id: Date.now(), date: t}]);
    setLf({ subject:"", unit:"", tbPages:"", content:"", wkPages:"" });
    setShowLessonForm(false);
  }
  function addJukuLog() {
    if (!jf.subject && !jf.studied) return;
    setJukuLogs(p => [...p, {...jf, id: Date.now(), date: t}]);
    setJf({ subject:"", studied:"", understood:"", unclear:"" });
    setShowJukuForm(false);
  }

  function NoTimeRow({ it }) {
    const cfg = ITEM_TYPES[it.type] || { color: COLORS.gray, icon: "📅" };
    return (
      <div style={{ display: "flex", alignItems: "center", gap: 8, padding: "9px 12px",
        background: it.done ? COLORS.card2 : COLORS.card, border: `1px solid ${COLORS.border}`,
        borderRadius: 12, marginBottom: 6, opacity: it.done ? 0.45 : 1 }}>
        <button onClick={() => toggle(it.id)} style={{ width: 22, height: 22, minWidth: 22, borderRadius: 6,
          background: it.done ? COLORS.green : "transparent",
          border: it.done ? "none" : `2px solid ${COLORS.border}`,
          cursor: "pointer", display: "flex", alignItems: "center", justifyContent: "center" }}>
          {it.done && <span style={{ color: "#fff", fontSize: 12, fontWeight: 700 }}>✓</span>}
        </button>
        <div style={{ flex: 1 }}>
          <div style={{ color: it.done ? COLORS.gray : COLORS.text, fontSize: 13, fontWeight: 600,
            textDecoration: it.done ? "line-through" : "none" }}>{it.title}</div>
          <div style={{ display: "flex", gap: 4, marginTop: 3, flexWrap: "wrap" }}>
            <Badge color={cfg.color}>{cfg.icon} {it.type}</Badge>
            {it.subject && <Badge color={COLORS.gray}>{it.subject}</Badge>}
            {it.textbook && <Badge color={COLORS.blue}>{it.textbook}</Badge>}
            {it.pages && <Badge color={COLORS.purple}>{it.pages}</Badge>}
            {it.due && <Badge color={COLORS.red}>期限:{it.due}</Badge>}
          </div>
        </div>
        <button onClick={() => remove(it.id)} style={{ background: "none", border: "none",
          cursor: "pointer", color: COLORS.gray, fontSize: 14, padding: 0 }}>✕</button>
      </div>
    );
  }

  return (
    <div>
      <div style={{ display: "flex", justifyContent: "space-between", alignItems: "flex-end", marginBottom: 12 }}>
        <div>
          <div style={{ color: COLORS.gray, fontSize: 12 }}>{fmtDate(t)}</div>
          <div style={{ fontSize: 21, fontWeight: 800, color: COLORS.text }}>今日のやること</div>
        </div>
        <div style={{ display: "flex", flexDirection: "column", alignItems: "flex-end", gap: 6 }}>
          <div style={{ background: COLORS.accent+"22", border: `1px solid ${COLORS.accent}44`,
            borderRadius: 99, padding: "4px 12px" }}>
            <span style={{ color: COLORS.accent, fontWeight: 800, fontSize: 14 }}>⭐ {totalPts}pt</span>
          </div>
          <ViewToggle value={viewMode} onChange={setViewMode}/>
        </div>
      </div>

      {todayJuku.length > 0 && (
        <>
          <SectionLabel color={COLORS.red}>🔔 塾からのやることリスト</SectionLabel>
          {todayJuku.map(j => (
            <Card key={j.id} style={{ background: "#1a0d0d", border: `2px solid ${COLORS.red}55` }}>
              <div style={{ display: "flex", gap: 6, flexWrap: "wrap", marginBottom: 6 }}>
                <Badge color={COLORS.red}>必須</Badge>
                <Badge color={JUKU_COLORS[j.jukuType] || COLORS.accent}>{j.jukuType}</Badge>
                {j.subject && <Badge color={COLORS.gray}>{j.subject}</Badge>}
                {j.startTime && <Badge color={COLORS.accent}>⏰{j.startTime}{j.endTime ? `〜${j.endTime}` : ""}</Badge>}
              </div>
              <div style={{ color: COLORS.text, fontWeight: 700, fontSize: 14 }}>{j.title}</div>
              {j.detail && <div style={{ color: COLORS.gray, fontSize: 12, marginTop: 3 }}>{j.detail}</div>}
            </Card>
          ))}
        </>
      )}

      {/* 近いテスト対策 */}
      {upcomingTests.length > 0 && (
        <>
          <SectionLabel color={COLORS.red}>📝 近いテスト（テスト対策タブで管理）</SectionLabel>
          {upcomingTests.map(tp => {
            const diff = Math.ceil((new Date(tp.date) - today) / 86400000);
            const pending = tp.todos ? tp.todos.filter(td => !td.done).length : 0;
            return (
              <Card key={tp.id} style={{ background: "#1a0d0d", border: `1px solid ${COLORS.red}44`, padding: "10px 14px" }}>
                <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center" }}>
                  <div>
                    <div style={{ color: COLORS.text, fontWeight: 700, fontSize: 14 }}>{tp.name}</div>
                    <div style={{ color: COLORS.gray, fontSize: 11, marginTop: 2 }}>
                      残り {pending}件のやること
                    </div>
                  </div>
                  <div style={{ textAlign: "right" }}>
                    <div style={{ color: diff <= 3 ? COLORS.red : COLORS.accent, fontWeight: 800, fontSize: 18 }}>
                      {diff === 0 ? "今日!" : `あと${diff}日`}
                    </div>
                    <div style={{ color: COLORS.gray, fontSize: 10 }}>{tp.date}</div>
                  </div>
                </div>
              </Card>
            );
          })}
        </>
      )}

      {warnings.length > 0 && (
        <Card style={{ background: "#1f1500", border: `1px solid ${COLORS.accent}44`, padding: "9px 13px" }}>
          <div style={{ color: COLORS.accent, fontSize: 11, fontWeight: 700, marginBottom: 5 }}>⚠ 期限が近いタスク</div>
          {warnings.slice(0, 3).map(w => {
            const d = Math.ceil((new Date(w.due) - today) / 86400000);
            return (
              <div key={w.id} style={{ display: "flex", justifyContent: "space-between",
                padding: "3px 0", borderBottom: `1px solid ${COLORS.border}`, fontSize: 13 }}>
                <span style={{ color: COLORS.text }}>{w.title}</span>
                <span style={{ color: d <= 2 ? COLORS.red : COLORS.accent, fontWeight: 700 }}>
                  {d === 0 ? "今日！" : d === 1 ? "明日！" : `あと${d}日`}
                </span>
              </div>
            );
          })}
        </Card>
      )}

      {(pending.length + done.length) > 0 && (
        <Card style={{ padding: "9px 13px" }}>
          <div style={{ display: "flex", justifyContent: "space-between", marginBottom: 5 }}>
            <span style={{ color: COLORS.gray, fontSize: 12 }}>今日の進捗</span>
            <span style={{ color: COLORS.green, fontSize: 12, fontWeight: 700 }}>{done.length}/{pending.length+done.length}</span>
          </div>
          <div style={{ background: COLORS.card2, borderRadius: 99, height: 6, overflow: "hidden" }}>
            <div style={{ height: "100%", borderRadius: 99, transition: "width .4s",
              width: `${(pending.length+done.length) ? (done.length/(pending.length+done.length))*100 : 0}%`,
              background: `linear-gradient(90deg,${COLORS.green},${COLORS.blue})` }}/>
          </div>
        </Card>
      )}

      {viewMode === "vertical" && (
        <>
          <VerticalTimeline items={items} jukuItems={jukuItems} date={t}
            setItems={setItems} onAddItem={it => setItems(p => [...p, it])}/>
          {(pending.length > 0 || done.length > 0) && (
            <div style={{ marginTop: 10 }}>
              <SectionLabel>タスク（時間指定なし）</SectionLabel>
              {[...pending,...done].map(it => <NoTimeRow key={it.id} it={it}/>)}
            </div>
          )}
        </>
      )}

      {viewMode === "list" && (
        <>
          {withTime.length > 0 && (
            <>
              <SectionLabel>⏰ タイムスケジュール</SectionLabel>
              {withTime.map(it => {
                const cfg = ITEM_TYPES[it.type] || { color: COLORS.gray, icon: "📅" };
                const past = it.endTime ? it.endTime < nowStr : it.startTime < nowStr;
                const cur = it.startTime <= nowStr && (!it.endTime || it.endTime >= nowStr);
                return (
                  <div key={it.id} style={{ display: "flex", marginBottom: 7 }}>
                    <div style={{ width: 54, flexShrink: 0, paddingRight: 8, paddingTop: 10, textAlign: "right" }}>
                      <div style={{ color: cur ? COLORS.green : past ? COLORS.gray : COLORS.accent, fontSize: 11, fontWeight: 700 }}>{it.startTime}</div>
                      {it.endTime && <div style={{ color: COLORS.gray, fontSize: 10 }}>{it.endTime}</div>}
                    </div>
                    <div style={{ display: "flex", flexDirection: "column", alignItems: "center", marginRight: 8 }}>
                      <div style={{ width: 10, height: 10, borderRadius: "50%", marginTop: 11,
                        background: cur ? COLORS.green : past ? COLORS.gray : cfg.color,
                        boxShadow: cur ? `0 0 0 4px ${COLORS.green}33` : "" }}/>
                      <div style={{ width: 2, flex: 1, background: COLORS.border, marginTop: 2 }}/>
                    </div>
                    <div style={{ flex: 1, background: cur ? "#0d1a0d" : past ? COLORS.card2 : COLORS.card,
                      border: `1px solid ${cur ? COLORS.green : COLORS.border}`,
                      borderLeft: `3px solid ${cur ? COLORS.green : past ? COLORS.gray : cfg.color}`,
                      borderRadius: 10, padding: "8px 11px", opacity: past ? 0.55 : 1 }}>
                      {cur && <div style={{ color: COLORS.green, fontSize: 10, fontWeight: 700, marginBottom: 2 }}>▶ 実施中</div>}
                      <div style={{ color: COLORS.text, fontWeight: 600, fontSize: 13 }}>{it.title}</div>
                      <div style={{ display: "flex", gap: 4, marginTop: 4, flexWrap: "wrap" }}>
                        <Badge color={cfg.color}>{cfg.icon} {it.type}</Badge>
                        {it.subject && <Badge color={COLORS.gray}>{it.subject}</Badge>}
                      </div>
                    </div>
                  </div>
                );
              })}
            </>
          )}
          {[...pending,...done].map(it => <NoTimeRow key={it.id} it={it}/>)}
        </>
      )}

      {pending.length === 0 && withTime.length === 0 && todayJuku.length === 0 && (
        <Card style={{ textAlign: "center", padding: 24 }}>
          <div style={{ fontSize: 24, marginBottom: 6 }}>✅</div>
          <div style={{ color: COLORS.gray, fontSize: 13 }}>今日のタスクを追加しよう</div>
        </Card>
      )}

      {priv.length > 0 && (
        <>
          <SectionLabel>🔒 プライベート（自分だけ）</SectionLabel>
          {priv.map(it => (
            <div key={it.id} style={{ display: "flex", alignItems: "center", gap: 8, padding: "9px 12px",
              background: COLORS.card2, border: `1px solid ${COLORS.border}`, borderRadius: 12, marginBottom: 6 }}>
              <button onClick={() => toggle(it.id)} style={{ width: 22, height: 22, minWidth: 22, borderRadius: 6,
                background: it.done ? COLORS.green : "transparent",
                border: it.done ? "none" : `2px solid ${COLORS.border}`,
                cursor: "pointer", display: "flex", alignItems: "center", justifyContent: "center" }}>
                {it.done && <span style={{ color: "#fff", fontSize: 12, fontWeight: 700 }}>✓</span>}
              </button>
              <div style={{ flex: 1, fontSize: 13, color: it.done ? COLORS.gray : COLORS.text,
                textDecoration: it.done ? "line-through" : "none" }}>{it.title}</div>
              <span style={{ color: COLORS.gray, fontSize: 12 }}>🔒</span>
              <button onClick={() => remove(it.id)} style={{ background: "none", border: "none",
                cursor: "pointer", color: COLORS.gray, fontSize: 14, padding: 0 }}>✕</button>
            </div>
          ))}
        </>
      )}

      {showItemForm
        ? <ItemForm
            onAdd={it => { setItems(p => [...p, it]); setShowItemForm(false); }}
            onAddMultiple={arr => { setItems(p => [...p, ...arr]); setShowItemForm(false); }}
            onCancel={() => setShowItemForm(false)}/>
        : <button onClick={() => setShowItemForm(true)} style={{ width: "100%", padding: "11px",
            background: "transparent", border: `2px dashed ${COLORS.border}`, borderRadius: 13,
            color: COLORS.gray, fontSize: 13, cursor: "pointer", marginBottom: 16 }}>
            ＋ やること・予定を追加（複数日分割・AI計画対応）
          </button>
      }

      {/* 授業記録 */}
      <div style={{ borderTop: `1px solid ${COLORS.border}`, paddingTop: 14 }}>
        <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", marginBottom: 8 }}>
          <div>
            <div style={{ fontSize: 15, fontWeight: 800, color: COLORS.text }}>🏫 今日の授業記録</div>
            <div style={{ color: COLORS.gray, fontSize: 11 }}>習った単元・ワーク対応ページ</div>
          </div>
          {!showLessonForm && <Ghost onClick={() => setShowLessonForm(true)}>＋ 追加</Ghost>}
        </div>
        {todayLessons.map(l => (
          <Card key={l.id} style={{ background: "#0d1a20", border: `1px solid ${COLORS.blue}33` }}>
            <div style={{ display: "flex", justifyContent: "space-between" }}>
              <div style={{ flex: 1 }}>
                <div style={{ display: "flex", gap: 5, flexWrap: "wrap", marginBottom: 6 }}>
                  <Badge color={COLORS.blue}>{l.subject}</Badge>
                  {l.unit && <Badge color={COLORS.gray}>{l.unit}</Badge>}
                  {l.tbPages && <Badge color={COLORS.gray}>教科書 p.{l.tbPages}</Badge>}
                </div>
                {l.content && <div style={{ color: COLORS.text, fontSize: 13, lineHeight: 1.6, marginBottom: 6 }}>{l.content}</div>}
                {l.wkPages && <Badge color={COLORS.green}>📝 ワーク p.{l.wkPages}</Badge>}
              </div>
              <button onClick={() => setLessons(p => p.filter(x => x.id !== l.id))}
                style={{ background: "none", border: "none", cursor: "pointer", color: COLORS.gray, fontSize: 14, marginLeft: 8 }}>✕</button>
            </div>
          </Card>
        ))}
        {showLessonForm && (
          <Card style={{ background: COLORS.card2, border: `1px solid ${COLORS.blue}44` }}>
            <div style={{ display: "flex", flexDirection: "column", gap: 8 }}>
              <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: 8 }}>
                <Input value={lf.subject} onChange={v => setLf(p => ({...p, subject: v}))} placeholder="科目"/>
                <Input value={lf.unit} onChange={v => setLf(p => ({...p, unit: v}))} placeholder="単元"/>
              </div>
              <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: 8 }}>
                <div>
                  <div style={{ color: COLORS.gray, fontSize: 11, marginBottom: 3 }}>教科書ページ</div>
                  <Input value={lf.tbPages} onChange={v => setLf(p => ({...p, tbPages: v}))} placeholder="45〜48"/>
                </div>
                <div>
                  <div style={{ color: COLORS.gray, fontSize: 11, marginBottom: 3 }}>ワーク対応ページ</div>
                  <Input value={lf.wkPages} onChange={v => setLf(p => ({...p, wkPages: v}))} placeholder="22〜24"/>
                </div>
              </div>
              <Textarea value={lf.content} onChange={v => setLf(p => ({...p, content: v}))} placeholder="今日習ったこと" rows={2}/>
              <div style={{ display: "flex", gap: 8 }}>
                <Button onClick={addLesson} color={COLORS.blue} style={{ flex: 1 }}>記録する</Button>
                <Ghost onClick={() => setShowLessonForm(false)}>キャンセル</Ghost>
              </div>
            </div>
          </Card>
        )}
        {todayLessons.length === 0 && !showLessonForm && (
          <div style={{ color: COLORS.gray, fontSize: 12, textAlign: "center", padding: "8px 0" }}>今日の授業をまだ記録していません</div>
        )}
      </div>

      {/* 塾の記録 */}
      <div style={{ borderTop: `1px solid ${COLORS.border}`, paddingTop: 14, marginTop: 6 }}>
        <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", marginBottom: 8 }}>
          <div>
            <div style={{ fontSize: 15, fontWeight: 800, color: COLORS.text }}>📚 今日の塾の記録</div>
            <div style={{ color: COLORS.gray, fontSize: 11 }}>理解・わからなかったこと</div>
          </div>
          {!showJukuForm && <Ghost onClick={() => setShowJukuForm(true)}>＋ 追加</Ghost>}
        </div>
        {todayJLogs.map(j => (
          <Card key={j.id} style={{ background: "#1a0d20", border: `1px solid ${COLORS.purple}33` }}>
            <div style={{ display: "flex", justifyContent: "space-between" }}>
              <div style={{ flex: 1 }}>
                {j.subject && <Badge color={COLORS.purple}>{j.subject}</Badge>}
                <div style={{ marginTop: 8, display: "flex", flexDirection: "column", gap: 5 }}>
                  {j.studied && <div><span style={{ color: COLORS.gray, fontSize: 11, fontWeight: 700 }}>📌 </span><span style={{ color: COLORS.text, fontSize: 13 }}>{j.studied}</span></div>}
                  {j.understood && <div><span style={{ color: COLORS.green, fontSize: 11, fontWeight: 700 }}>✅ </span><span style={{ color: COLORS.text, fontSize: 13 }}>{j.understood}</span></div>}
                  {j.unclear && <div><span style={{ color: COLORS.red, fontSize: 11, fontWeight: 700 }}>❓ </span><span style={{ color: COLORS.text, fontSize: 13 }}>{j.unclear}</span></div>}
                </div>
              </div>
              <button onClick={() => setJukuLogs(p => p.filter(x => x.id !== j.id))}
                style={{ background: "none", border: "none", cursor: "pointer", color: COLORS.gray, fontSize: 14, marginLeft: 8 }}>✕</button>
            </div>
          </Card>
        ))}
        {showJukuForm && (
          <Card style={{ background: COLORS.card2, border: `1px solid ${COLORS.purple}44` }}>
            <div style={{ display: "flex", flexDirection: "column", gap: 8 }}>
              <Input value={jf.subject} onChange={v => setJf(p => ({...p, subject: v}))} placeholder="科目"/>
              <div>
                <div style={{ color: COLORS.gray, fontSize: 11, marginBottom: 3 }}>📌 今日やったこと</div>
                <Textarea value={jf.studied} onChange={v => setJf(p => ({...p, studied: v}))} placeholder="例：二次方程式の練習" rows={2}/>
              </div>
              <div>
                <div style={{ color: COLORS.green, fontSize: 11, fontWeight: 700, marginBottom: 3 }}>✅ 理解できたこと</div>
                <Textarea value={jf.understood} onChange={v => setJf(p => ({...p, understood: v}))} placeholder="公式の使い方" rows={2}/>
              </div>
              <div>
                <div style={{ color: COLORS.red, fontSize: 11, fontWeight: 700, marginBottom: 3 }}>❓ わからなかったこと</div>
                <Textarea value={jf.unclear} onChange={v => setJf(p => ({...p, unclear: v}))} placeholder="判別式の意味" rows={2}/>
              </div>
              <div style={{ display: "flex", gap: 8 }}>
                <Button onClick={addJukuLog} color={COLORS.purple} style={{ flex: 1 }}>記録する</Button>
                <Ghost onClick={() => setShowJukuForm(false)}>キャンセル</Ghost>
              </div>
            </div>
          </Card>
        )}
        {todayJLogs.length === 0 && !showJukuForm && (
          <div style={{ color: COLORS.gray, fontSize: 12, textAlign: "center", padding: "8px 0" }}>今日の塾の内容をまだ記録していません</div>
        )}
      </div>
    </div>
  );
}

// ══ TEST PREP TAB ══
function TestPrepTab({ testPlans, setTestPlans, items, setItems }) {
  const t = todayStr();
  const [showForm, setShowForm] = useState(false);
  const [expandedId, setExpandedId] = useState(null);
  const [expandedSection, setExpandedSection] = useState({});
  const [tf, setTf] = useState({ name:"", date:"", subjects:[] });
  const [newSubject, setNewSubject] = useState("");
  const [newTodo, setNewTodo] = useState({});
  const [newSub, setNewSub] = useState({});
  const [aiLoading, setAiLoading] = useState({});
  const [expandedSubId, setExpandedSubId] = useState(null);

  function toggleSection(planId, section) {
    setExpandedSection(p => ({...p, [planId+section]: !p[planId+section]}));
  }

  function addPlan() {
    if (!tf.name || !tf.date) return;
    const id = Date.now();
    setTestPlans(p => [...p, {
      id, name: tf.name, date: tf.date, subjects: tf.subjects,
      todos: [], scope: {}, submissions: []
    }]);
    setTf({ name:"", date:"", subjects:[] }); setNewSubject(""); setShowForm(false);
    setExpandedId(id);
  }

  function addSubjectToForm() {
    if (!newSubject.trim()) return;
    setTf(p => ({...p, subjects: [...p.subjects, newSubject.trim()]}));
    setNewSubject("");
  }

  function addTodo(planId, text, subject) {
    if (!text.trim()) return;
    setTestPlans(p => p.map(tp => tp.id === planId
      ? { ...tp, todos: [...(tp.todos||[]), { id: Date.now(), text: text.trim(), subject, done: false }] }
      : tp
    ));
    setNewTodo(p => ({...p, [planId+subject]: ""}));
  }

  function toggleTodo(planId, todoId) {
    setTestPlans(p => p.map(tp => tp.id === planId
      ? { ...tp, todos: tp.todos.map(td => td.id === todoId ? {...td, done: !td.done} : td) }
      : tp
    ));
  }

  function removeTodo(planId, todoId) {
    setTestPlans(p => p.map(tp => tp.id === planId
      ? { ...tp, todos: tp.todos.filter(td => td.id !== todoId) }
      : tp
    ));
  }

  function updateScope(planId, subject, value) {
    setTestPlans(p => p.map(tp => tp.id === planId
      ? { ...tp, scope: { ...(tp.scope||{}), [subject]: value } }
      : tp
    ));
  }

  // ── 提出物 functions ──
  function addSubmission(planId) {
    const s = newSub[planId] || {};
    if (!s.name) return;
    setTestPlans(p => p.map(tp => tp.id === planId
      ? { ...tp, submissions: [...(tp.submissions||[]), {
          id: Date.now(), name: s.name, dueDate: s.dueDate||"",
          location: s.location||"", method: s.method||"",
          pages: s.pages||"", textbook: s.textbook||"",
          minsPerSession: s.minsPerSession||"60",
          done: false, sessions: []
        }] }
      : tp
    ));
    setNewSub(p => ({...p, [planId]: {}}));
  }

  function toggleSubmission(planId, subId) {
    setTestPlans(p => p.map(tp => tp.id === planId
      ? { ...tp, submissions: (tp.submissions||[]).map(s => s.id === subId ? {...s, done: !s.done} : s) }
      : tp
    ));
  }

  function updateSubmission(planId, subId, field, val) {
    setTestPlans(p => p.map(tp => tp.id === planId
      ? { ...tp, submissions: (tp.submissions||[]).map(s => s.id === subId ? {...s, [field]: val} : s) }
      : tp
    ));
  }

  function addSubSession(planId, subId) {
    setTestPlans(p => p.map(tp => tp.id === planId
      ? { ...tp, submissions: (tp.submissions||[]).map(s => s.id === subId
          ? { ...s, sessions: [...(s.sessions||[]), { id: Date.now(), date: t, startTime:"", endTime:"", pages:"", note:"" }] }
          : s) }
      : tp
    ));
  }

  function updateSubSession(planId, subId, sessId, field, val) {
    setTestPlans(p => p.map(tp => tp.id === planId
      ? { ...tp, submissions: (tp.submissions||[]).map(s => s.id === subId
          ? { ...s, sessions: (s.sessions||[]).map(ss => ss.id === sessId ? {...ss, [field]: val} : ss) }
          : s) }
      : tp
    ));
  }

  function removeSubSession(planId, subId, sessId) {
    setTestPlans(p => p.map(tp => tp.id === planId
      ? { ...tp, submissions: (tp.submissions||[]).map(s => s.id === subId
          ? { ...s, sessions: (s.sessions||[]).filter(ss => ss.id !== sessId) }
          : s) }
      : tp
    ));
  }

  async function getSubAI(planId, sub) {
    if (!sub.name || !sub.dueDate) { alert("提出物名と提出日を入力してください"); return; }
    setAiLoading(p => ({...p, [sub.id]: true}));
    try {
      const daysLeft = Math.ceil((new Date(sub.dueDate) - new Date(t)) / 86400000);
      const prompt = `提出課題: ${sub.name}\nテキスト: ${sub.textbook||"未指定"}\nページ/内容: ${sub.pages||"未指定"}\n提出日: ${sub.dueDate}（今日から${daysLeft}日）\n1回の目安: ${sub.minsPerSession||60}分\n\n提出日2日前までに終わる無理のない日割りプランをJSONのみで返してください:\n[{"date":"YYYY-MM-DD","startTime":"HH:MM","endTime":"HH:MM","pages":"p.X〜Y","note":"メモ"}]`;
      const res = await fetch("https://api.anthropic.com/v1/messages", {
        method:"POST", headers:{"Content-Type":"application/json"},
        body: JSON.stringify({ model:"claude-sonnet-4-20250514", max_tokens:800,
          messages:[{role:"user", content:prompt}] })
      });
      const d = await res.json();
      const raw = d.content?.[0]?.text||"[]";
      const suggested = JSON.parse(raw.replace(/```json|```/g,"").trim());
      const newSessions = suggested.map((s,i) => ({id: Date.now()+i, ...s}));
      setTestPlans(p => p.map(tp => tp.id === planId
        ? { ...tp, submissions: (tp.submissions||[]).map(s => s.id === sub.id
            ? { ...s, sessions: newSessions }
            : s) }
        : tp
      ));
    } catch(e) { alert("AI提案に失敗しました"); }
    setAiLoading(p => ({...p, [sub.id]: false}));
  }

  function addSubSessionAsTask(planId, subName, sess, dueDate) {
    setItems(p => [...p, {
      id: Date.now(), title: `【提出】${subName}${sess.pages ? " "+sess.pages : ""}`,
      type: "学校の課題", subject: "", date: sess.date,
      due: dueDate, startTime: sess.startTime, endTime: sess.endTime,
      pages: sess.pages, memo: sess.note||"", done: false
    }]);
    alert("スケジュールに追加しました！");
  }

  function removeSubmission(planId, subId) {
    setTestPlans(p => p.map(tp => tp.id === planId
      ? { ...tp, submissions: (tp.submissions||[]).filter(s => s.id !== subId) }
      : tp
    ));
  }

  function addTodoAsTask(planId, todo) {
    const plan = testPlans.find(tp => tp.id === planId);
    if (!plan) return;
    setItems(p => [...p, {
      id: Date.now(), title: `【${plan.name}】${todo.text}`,
      type: "テスト勉強", subject: todo.subject || "", date: t,
      due: plan.date, startTime: "", endTime: "", pages: "", memo: "", done: false
    }]);
    alert("今日のやることに追加しました！");
  }

  function deletePlan(planId) { setTestPlans(p => p.filter(tp => tp.id !== planId)); }

  const active = testPlans.filter(tp => tp.date >= t).sort((a,b) => a.date.localeCompare(b.date));
  const past   = testPlans.filter(tp => tp.date < t).sort((a,b) => b.date.localeCompare(a.date));

  return (
    <div>
      <div style={{ fontSize: 21, fontWeight: 800, color: COLORS.text, marginBottom: 4 }}>テスト対策</div>
      <div style={{ color: COLORS.gray, fontSize: 12, marginBottom: 14 }}>テストごとに範囲・やること・提出物を管理</div>

      {!showForm ? (
        <button onClick={() => setShowForm(true)} style={{ width: "100%", padding: "11px",
          background: "transparent", border: `2px dashed ${COLORS.red}55`, borderRadius: 13,
          color: COLORS.red, fontSize: 13, cursor: "pointer", marginBottom: 14, fontWeight: 700 }}>
          ＋ テストを登録する
        </button>
      ) : (
        <Card style={{ background: "#1a0d0d", border: `1px solid ${COLORS.red}44`, marginBottom: 14 }}>
          <div style={{ color: COLORS.red, fontWeight: 700, fontSize: 13, marginBottom: 12 }}>テストを登録</div>
          <div style={{ display: "flex", flexDirection: "column", gap: 8 }}>
            <Input value={tf.name} onChange={v => setTf(p => ({...p, name: v}))} placeholder="テスト名（例：2月 定期テスト）"/>
            <div>
              <div style={{ color: COLORS.gray, fontSize: 11, marginBottom: 3 }}>テスト日</div>
              <Input type="date" value={tf.date} onChange={v => setTf(p => ({...p, date: v}))}/>
            </div>
            <div>
              <div style={{ color: COLORS.gray, fontSize: 11, marginBottom: 5 }}>科目を追加</div>
              <div style={{ display: "flex", gap: 5, flexWrap: "wrap", marginBottom: 7 }}>
                {["国語","数学","英語","理科","社会","その他"].map(s => (
                  <button key={s} onClick={() => {
                    if (!tf.subjects.includes(s)) setTf(p => ({...p, subjects: [...p.subjects, s]}));
                  }} style={{ padding: "4px 10px", borderRadius: 99, fontSize: 12, cursor: "pointer",
                    border: `1px solid ${tf.subjects.includes(s) ? COLORS.accent : COLORS.border}`,
                    background: tf.subjects.includes(s) ? COLORS.accent+"22" : "transparent",
                    color: tf.subjects.includes(s) ? COLORS.accent : COLORS.gray }}>{s}</button>
                ))}
              </div>
              <div style={{ display: "flex", gap: 6 }}>
                <Input value={newSubject} onChange={setNewSubject} placeholder="その他の科目"/>
                <Ghost onClick={addSubjectToForm}>追加</Ghost>
              </div>
              {tf.subjects.length > 0 && (
                <div style={{ display: "flex", gap: 5, flexWrap: "wrap", marginTop: 6 }}>
                  {tf.subjects.map(s => (
                    <Badge key={s} color={COLORS.accent}>{s}
                      <button onClick={() => setTf(p => ({...p, subjects: p.subjects.filter(x => x !== s)}))}
                        style={{ background: "none", border: "none", color: COLORS.accent, cursor: "pointer", marginLeft: 4, fontSize: 11 }}>✕</button>
                    </Badge>
                  ))}
                </div>
              )}
            </div>
            <div style={{ display: "flex", gap: 8 }}>
              <Button onClick={addPlan} color={COLORS.red} style={{ flex: 1 }}>登録する</Button>
              <Ghost onClick={() => setShowForm(false)}>キャンセル</Ghost>
            </div>
          </div>
        </Card>
      )}

      {active.length === 0 && !showForm && (
        <Card><div style={{ textAlign: "center", padding: 20, color: COLORS.gray, fontSize: 13 }}>
          テストを登録してやることを管理しよう
        </div></Card>
      )}

      {active.map(tp => {
        const diff = Math.ceil((new Date(tp.date) - new Date()) / 86400000);
        const totalTodos = (tp.todos||[]).length;
        const doneTodos  = (tp.todos||[]).filter(td => td.done).length;
        const totalSubs  = (tp.submissions||[]).length;
        const doneSubs   = (tp.submissions||[]).filter(s => s.done).length;
        const isExp = expandedId === tp.id;
        const ns = newSub[tp.id] || {};

        return (
          <Card key={tp.id} style={{ border: `1px solid ${COLORS.red}44`, marginBottom: 10 }}>
            {/* ヘッダー */}
            <div style={{ display: "flex", justifyContent: "space-between", alignItems: "flex-start", marginBottom: 8 }}>
              <div style={{ flex: 1 }}>
                <div style={{ color: COLORS.text, fontWeight: 800, fontSize: 16 }}>{tp.name}</div>
                <div style={{ color: COLORS.gray, fontSize: 12, marginTop: 2 }}>{tp.date} · {tp.subjects?.join("・")||"科目未設定"}</div>
              </div>
              <div style={{ textAlign: "right", marginLeft: 10 }}>
                <div style={{ color: diff<=3?COLORS.red:diff<=7?COLORS.accent:COLORS.blue, fontWeight:800, fontSize:20 }}>
                  {diff===0?"今日!":diff<0?"終了":`あと${diff}日`}
                </div>
              </div>
            </div>

            {/* 進捗バー */}
            {(totalTodos > 0 || totalSubs > 0) && (
              <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: 8, marginBottom: 8 }}>
                {totalTodos > 0 && (
                  <div>
                    <div style={{ display: "flex", justifyContent: "space-between", marginBottom: 3 }}>
                      <span style={{ color: COLORS.gray, fontSize: 11 }}>やること</span>
                      <span style={{ color: COLORS.green, fontSize: 11, fontWeight: 700 }}>{doneTodos}/{totalTodos}</span>
                    </div>
                    <div style={{ background: COLORS.card2, borderRadius: 99, height: 5, overflow: "hidden" }}>
                      <div style={{ height: "100%", borderRadius: 99, background: `linear-gradient(90deg,${COLORS.red},${COLORS.accent})`,
                        width: `${totalTodos?(doneTodos/totalTodos)*100:0}%` }}/>
                    </div>
                  </div>
                )}
                {totalSubs > 0 && (
                  <div>
                    <div style={{ display: "flex", justifyContent: "space-between", marginBottom: 3 }}>
                      <span style={{ color: COLORS.gray, fontSize: 11 }}>提出物</span>
                      <span style={{ color: COLORS.blue, fontSize: 11, fontWeight: 700 }}>{doneSubs}/{totalSubs}</span>
                    </div>
                    <div style={{ background: COLORS.card2, borderRadius: 99, height: 5, overflow: "hidden" }}>
                      <div style={{ height: "100%", borderRadius: 99, background: `linear-gradient(90deg,${COLORS.blue},${COLORS.purple})`,
                        width: `${totalSubs?(doneSubs/totalSubs)*100:0}%` }}/>
                    </div>
                  </div>
                )}
              </div>
            )}

            {/* 開閉ボタン */}
            <div style={{ display: "flex", gap: 6, marginBottom: isExp ? 12 : 0 }}>
              <button onClick={() => setExpandedId(isExp ? null : tp.id)}
                style={{ flex: 1, padding: "7px", background: COLORS.card2, border: `1px solid ${COLORS.border}`,
                  borderRadius: 8, color: COLORS.text, fontSize: 12, fontWeight: 700, cursor: "pointer" }}>
                {isExp ? "▲ 閉じる" : "▼ 詳細を開く"}
              </button>
              <button onClick={() => deletePlan(tp.id)}
                style={{ padding: "7px 12px", background: "transparent", border: `1px solid ${COLORS.border}`,
                  borderRadius: 8, color: COLORS.gray, fontSize: 12, cursor: "pointer" }}>削除</button>
            </div>

            {isExp && (
              <div>
                {/* ━━━ 提出物管理 ━━━ */}
                <div style={{ marginBottom: 12 }}>
                  <button onClick={() => toggleSection(tp.id, "sub")}
                    style={{ width: "100%", display: "flex", justifyContent: "space-between", alignItems: "center",
                      background: "#0d1a2a", border: `1px solid ${COLORS.blue}44`, borderRadius: 10,
                      padding: "9px 13px", cursor: "pointer", marginBottom: 6 }}>
                    <div style={{ color: COLORS.blue, fontWeight: 700, fontSize: 13 }}>
                      📋 提出物管理
                      {totalSubs > 0 && <span style={{ color: COLORS.gray, fontSize: 11, fontWeight: 400, marginLeft: 8 }}>{doneSubs}/{totalSubs}完了</span>}
                    </div>
                    <span style={{ color: COLORS.gray, fontSize: 12 }}>{expandedSection[tp.id+"sub"] ? "▲" : "▼"}</span>
                  </button>

                  {expandedSection[tp.id+"sub"] && (
                    <div style={{ background: COLORS.card2, borderRadius: 10, padding: "10px 12px", marginBottom: 8 }}>
                      {(tp.submissions||[]).map(s => {
                        const daysToSub = s.dueDate ? Math.ceil((new Date(s.dueDate) - new Date()) / 86400000) : null;
                        const isSubExp = expandedSubId === s.id;
                        const sessCount = (s.sessions||[]).length;
                        const sessDone  = (s.sessions||[]).filter(ss => ss._done).length;
                        return (
                          <div key={s.id} style={{ background: s.done ? COLORS.card : "#0d1520",
                            border: `1px solid ${s.done ? COLORS.border : COLORS.blue}55`,
                            borderRadius: 12, padding: "10px 12px", marginBottom: 10, opacity: s.done ? 0.7 : 1 }}>

                            {/* 提出物ヘッダー */}
                            <div style={{ display: "flex", alignItems: "flex-start", gap: 8, marginBottom: 6 }}>
                              <button onClick={() => toggleSubmission(tp.id, s.id)}
                                style={{ width:22, height:22, minWidth:22, borderRadius:6, marginTop:2,
                                  background: s.done?COLORS.green:"transparent",
                                  border: s.done?"none":`2px solid ${COLORS.blue}`,
                                  cursor:"pointer", display:"flex", alignItems:"center", justifyContent:"center", flexShrink:0 }}>
                                {s.done && <span style={{ color:"#fff", fontSize:12, fontWeight:700 }}>✓</span>}
                              </button>
                              <div style={{ flex:1 }}>
                                <div style={{ color:s.done?COLORS.gray:COLORS.text, fontWeight:700, fontSize:14,
                                  textDecoration:s.done?"line-through":"none" }}>{s.name}</div>
                                <div style={{ display:"flex", gap:5, flexWrap:"wrap", marginTop:4 }}>
                                  {s.dueDate && (
                                    <Badge color={daysToSub!==null&&daysToSub<=3&&!s.done?COLORS.red:COLORS.blue}>
                                      提出日:{s.dueDate}{daysToSub!==null&&!s.done?` (あと${daysToSub}日)`:""}
                                    </Badge>
                                  )}
                                  {s.method && <Badge color={COLORS.gray}>{s.method}</Badge>}
                                  {s.location && <Badge color={COLORS.gray}>📍{s.location}</Badge>}
                                  {s.textbook && <Badge color={COLORS.purple}>{s.textbook}</Badge>}
                                  {s.pages && <Badge color={COLORS.accent}>{s.pages}</Badge>}
                                  {sessCount>0 && <Badge color={COLORS.green}>📅 {sessCount}日に分割</Badge>}
                                </div>
                              </div>
                              <button onClick={() => removeSubmission(tp.id, s.id)}
                                style={{ background:"none", border:"none", cursor:"pointer", color:COLORS.gray, fontSize:13, flexShrink:0 }}>✕</button>
                            </div>

                            {/* スケジュール管理 */}
                            {!s.done && (
                              <div style={{ borderTop:`1px solid ${COLORS.border}`, paddingTop:8, marginTop:4 }}>
                                <div style={{ display:"flex", justifyContent:"space-between", alignItems:"center", marginBottom:6 }}>
                                  <div style={{ color:COLORS.blue, fontSize:12, fontWeight:700 }}>
                                    📅 取り組みスケジュール
                                    {sessCount>0 && <span style={{ color:COLORS.gray, fontWeight:400, marginLeft:6 }}>{sessDone}/{sessCount}完了</span>}
                                  </div>
                                  <button onClick={() => setExpandedSubId(isSubExp?null:s.id)}
                                    style={{ fontSize:11, padding:"3px 8px", borderRadius:6, cursor:"pointer",
                                      background:"transparent", border:`1px solid ${COLORS.border}`,
                                      color:COLORS.gray }}>
                                    {isSubExp?"▲閉じる":"▼開く"}
                                  </button>
                                </div>

                                {isSubExp && (
                                  <div>
                                    {/* AI提案ボタン */}
                                    <div style={{ display:"grid", gridTemplateColumns:"1fr 1fr", gap:6, marginBottom:8 }}>
                                      <div>
                                        <div style={{ color:COLORS.gray, fontSize:10, marginBottom:2 }}>1回の目安（分）</div>
                                        <Input type="number" value={s.minsPerSession||"60"}
                                          onChange={v => updateSubmission(tp.id, s.id, "minsPerSession", v)}
                                          placeholder="60"/>
                                      </div>
                                      <div style={{ display:"flex", alignItems:"flex-end" }}>
                                        <Button onClick={() => getSubAI(tp.id, s)} color={COLORS.blue}
                                          disabled={!!aiLoading[s.id]} style={{ width:"100%", fontSize:11 }}>
                                          {aiLoading[s.id]?"提案中...":"🤖 AI日割り提案"}
                                        </Button>
                                      </div>
                                    </div>
                                    {aiLoading[s.id] && (
                                      <div style={{ color:COLORS.blue, fontSize:12, textAlign:"center",
                                        padding:"8px", background:COLORS.card, borderRadius:8, marginBottom:8 }}>
                                        AIがスケジュールを計算中...
                                      </div>
                                    )}

                                    {/* セッション一覧 */}
                                    {(s.sessions||[]).map((ss,si) => (
                                      <div key={ss.id} style={{ background:COLORS.card, borderRadius:10,
                                        padding:"9px 11px", marginBottom:6,
                                        border:`1px solid ${ss._done?COLORS.green:COLORS.blue}33`,
                                        opacity: ss._done?0.6:1 }}>
                                        <div style={{ display:"flex", justifyContent:"space-between", alignItems:"center", marginBottom:5 }}>
                                          <div style={{ display:"flex", alignItems:"center", gap:6 }}>
                                            <button onClick={() => updateSubSession(tp.id, s.id, ss.id, "_done", !ss._done)}
                                              style={{ width:18, height:18, minWidth:18, borderRadius:5,
                                                background:ss._done?COLORS.green:"transparent",
                                                border:ss._done?"none":`2px solid ${COLORS.border}`,
                                                cursor:"pointer", display:"flex", alignItems:"center", justifyContent:"center" }}>
                                              {ss._done && <span style={{ color:"#fff", fontSize:10 }}>✓</span>}
                                            </button>
                                            <div style={{ color:COLORS.blue, fontSize:12, fontWeight:700 }}>Day {si+1}</div>
                                          </div>
                                          <div style={{ display:"flex", gap:6, alignItems:"center" }}>
                                            <button onClick={() => addSubSessionAsTask(tp.id, s.name, ss, s.dueDate)}
                                              style={{ fontSize:10, color:COLORS.accent, background:"none",
                                                border:`1px solid ${COLORS.accent}44`, borderRadius:5,
                                                padding:"2px 6px", cursor:"pointer", whiteSpace:"nowrap" }}>
                                              予定に追加
                                            </button>
                                            <button onClick={() => removeSubSession(tp.id, s.id, ss.id)}
                                              style={{ background:"none", border:"none", cursor:"pointer", color:COLORS.gray, fontSize:12 }}>✕</button>
                                          </div>
                                        </div>
                                        <div style={{ display:"grid", gridTemplateColumns:"1fr 1fr 1fr", gap:5, marginBottom:5 }}>
                                          <div>
                                            <div style={{ color:COLORS.gray, fontSize:10, marginBottom:2 }}>日付</div>
                                            <Input type="date" value={ss.date||""}
                                              onChange={v => updateSubSession(tp.id, s.id, ss.id, "date", v)}/>
                                          </div>
                                          <div>
                                            <div style={{ color:COLORS.gray, fontSize:10, marginBottom:2 }}>開始</div>
                                            <Input type="time" value={ss.startTime||""}
                                              onChange={v => updateSubSession(tp.id, s.id, ss.id, "startTime", v)}/>
                                          </div>
                                          <div>
                                            <div style={{ color:COLORS.gray, fontSize:10, marginBottom:2 }}>終了</div>
                                            <Input type="time" value={ss.endTime||""}
                                              onChange={v => updateSubSession(tp.id, s.id, ss.id, "endTime", v)}/>
                                          </div>
                                        </div>
                                        <div style={{ display:"grid", gridTemplateColumns:"1fr 1fr", gap:5 }}>
                                          <Input value={ss.pages||""} onChange={v => updateSubSession(tp.id, s.id, ss.id, "pages", v)}
                                            placeholder="ページ（p.1〜10）"/>
                                          <Input value={ss.note||""} onChange={v => updateSubSession(tp.id, s.id, ss.id, "note", v)}
                                            placeholder="メモ"/>
                                        </div>
                                      </div>
                                    ))}

                                    {/* 手動追加 */}
                                    <button onClick={() => addSubSession(tp.id, s.id)}
                                      style={{ width:"100%", padding:"7px",
                                        background:"transparent", border:`1px dashed ${COLORS.border}`,
                                        borderRadius:8, color:COLORS.gray, fontSize:12, cursor:"pointer", marginBottom:4 }}>
                                      ＋ セッションを手動追加
                                    </button>
                                  </div>
                                )}
                              </div>
                            )}
                          </div>
                        );
                      })}

                      {/* 提出物追加フォーム */}
                      <div style={{ background: COLORS.card, borderRadius: 10, padding: "10px 12px", border: `1px solid ${COLORS.border}` }}>
                        <div style={{ color: COLORS.blue, fontSize: 12, fontWeight: 700, marginBottom: 8 }}>＋ 提出物を追加</div>
                        <div style={{ display: "flex", flexDirection: "column", gap: 6 }}>
                          <Input value={ns.name||""} onChange={v => setNewSub(p => ({...p,[tp.id]:{...ns,name:v}}))} placeholder="提出物名（例：数学ワーク）"/>
                          <div style={{ display:"grid", gridTemplateColumns:"1fr 1fr", gap:6 }}>
                            <Input value={ns.textbook||""} onChange={v => setNewSub(p => ({...p,[tp.id]:{...ns,textbook:v}}))} placeholder="テキスト名"/>
                            <Input value={ns.pages||""} onChange={v => setNewSub(p => ({...p,[tp.id]:{...ns,pages:v}}))} placeholder="ページ（p.1〜50）"/>
                          </div>
                          <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: 6 }}>
                            <div>
                              <div style={{ color: COLORS.gray, fontSize: 10, marginBottom: 2 }}>提出日</div>
                              <Input type="date" value={ns.dueDate||""} onChange={v => setNewSub(p => ({...p,[tp.id]:{...ns,dueDate:v}}))}/>
                            </div>
                            <div>
                              <div style={{ color: COLORS.gray, fontSize: 10, marginBottom: 2 }}>提出方法</div>
                              <Select value={ns.method||""} onChange={v => setNewSub(p => ({...p,[tp.id]:{...ns,method:v}}))}>
                                <option value="">選択</option>
                                <option>授業内提出</option>
                                <option>ポスト投函</option>
                                <option>オンライン</option>
                                <option>その他</option>
                              </Select>
                            </div>
                          </div>
                          <Input value={ns.location||""} onChange={v => setNewSub(p => ({...p,[tp.id]:{...ns,location:v}}))} placeholder="提出場所（例：数学の先生の教卓）"/>
                          <Button onClick={() => addSubmission(tp.id)} color={COLORS.blue} style={{ width: "100%" }}>追加</Button>
                        </div>
                      </div>
                    </div>
                  )}
                </div>

                {/* ━━━ 科目別 範囲・やること ━━━ */}
                {(tp.subjects||[]).map(subj => {
                  const subTodos = (tp.todos||[]).filter(td => td.subject === subj);
                  const todoKey = tp.id + subj;
                  return (
                    <div key={subj} style={{ marginBottom: 10 }}>
                      <button onClick={() => toggleSection(tp.id, subj)}
                        style={{ width: "100%", display: "flex", justifyContent: "space-between", alignItems: "center",
                          background: COLORS.card2, border: `1px solid ${COLORS.border}`, borderRadius: 10,
                          padding: "9px 13px", cursor: "pointer", marginBottom: 4 }}>
                        <div style={{ color: COLORS.accent, fontWeight: 700, fontSize: 13 }}>
                          📚 {subj}
                          {subTodos.length > 0 && (
                            <span style={{ color: COLORS.gray, fontSize: 11, fontWeight: 400, marginLeft: 8 }}>
                              {subTodos.filter(td=>td.done).length}/{subTodos.length}完了
                            </span>
                          )}
                        </div>
                        <span style={{ color: COLORS.gray, fontSize: 12 }}>{expandedSection[tp.id+subj] ? "▲" : "▼"}</span>
                      </button>

                      {expandedSection[tp.id+subj] && (
                        <div style={{ background: COLORS.card2, borderRadius: 10, padding: "10px 12px" }}>
                          {/* 範囲 */}
                          <div style={{ marginBottom: 8 }}>
                            <div style={{ color: COLORS.gray, fontSize: 11, marginBottom: 4 }}>テスト範囲</div>
                            <Textarea value={(tp.scope||{})[subj]||""} onChange={v => updateScope(tp.id, subj, v)}
                              placeholder={`例：教科書p.45〜68、ワークp.22〜30\n二次方程式・因数分解`} rows={2}/>
                          </div>
                          {/* やることリスト */}
                          <div style={{ color: COLORS.gray, fontSize: 11, marginBottom: 5 }}>やることリスト</div>
                          {subTodos.map(td => (
                            <div key={td.id} style={{ display: "flex", alignItems: "center", gap: 7,
                              padding: "6px 8px", borderRadius: 8, marginBottom: 4,
                              background: td.done ? COLORS.card : "#1a1f30" }}>
                              <button onClick={() => toggleTodo(tp.id, td.id)}
                                style={{ width:20, height:20, minWidth:20, borderRadius:5,
                                  background: td.done?COLORS.green:"transparent",
                                  border: td.done?"none":`2px solid ${COLORS.border}`,
                                  cursor:"pointer", display:"flex", alignItems:"center", justifyContent:"center" }}>
                                {td.done && <span style={{ color:"#fff", fontSize:11 }}>✓</span>}
                              </button>
                              <span style={{ flex:1, fontSize:13, color:td.done?COLORS.gray:COLORS.text,
                                textDecoration:td.done?"line-through":"none" }}>{td.text}</span>
                              <button onClick={() => addTodoAsTask(tp.id, td)}
                                style={{ fontSize:10, color:COLORS.blue, background:"none", border:`1px solid ${COLORS.blue}44`,
                                  borderRadius:5, padding:"2px 6px", cursor:"pointer", whiteSpace:"nowrap" }}>今日に追加</button>
                              <button onClick={() => removeTodo(tp.id, td.id)}
                                style={{ background:"none", border:"none", cursor:"pointer", color:COLORS.gray, fontSize:13 }}>✕</button>
                            </div>
                          ))}
                          <div style={{ display:"flex", gap:6, marginTop:4 }}>
                            <Input value={newTodo[todoKey]||""} onChange={v => setNewTodo(p => ({...p,[todoKey]:v}))}
                              placeholder="やることを追加..." style={{ fontSize:12 }}/>
                            <Ghost onClick={() => addTodo(tp.id, newTodo[todoKey]||"", subj)} color={COLORS.accent}>追加</Ghost>
                          </div>
                        </div>
                      )}
                    </div>
                  );
                })}

                {/* 共通やること */}
                <div>
                  <button onClick={() => toggleSection(tp.id, "common")}
                    style={{ width: "100%", display: "flex", justifyContent: "space-between", alignItems: "center",
                      background: COLORS.card2, border: `1px solid ${COLORS.border}`, borderRadius: 10,
                      padding: "9px 13px", cursor: "pointer", marginBottom: 4 }}>
                    <div style={{ color: COLORS.gray, fontWeight: 700, fontSize: 13 }}>📌 共通やること</div>
                    <span style={{ color: COLORS.gray, fontSize: 12 }}>{expandedSection[tp.id+"common"] ? "▲" : "▼"}</span>
                  </button>
                  {expandedSection[tp.id+"common"] && (
                    <div style={{ background: COLORS.card2, borderRadius: 10, padding: "10px 12px" }}>
                      {(tp.todos||[]).filter(td => !td.subject || !(tp.subjects||[]).includes(td.subject)).map(td => (
                        <div key={td.id} style={{ display:"flex", alignItems:"center", gap:7,
                          padding:"6px 8px", borderRadius:8, marginBottom:4, background:COLORS.card }}>
                          <button onClick={() => toggleTodo(tp.id, td.id)}
                            style={{ width:20, height:20, minWidth:20, borderRadius:5,
                              background:td.done?COLORS.green:"transparent",
                              border:td.done?"none":`2px solid ${COLORS.border}`,
                              cursor:"pointer", display:"flex", alignItems:"center", justifyContent:"center" }}>
                            {td.done && <span style={{ color:"#fff", fontSize:11 }}>✓</span>}
                          </button>
                          <span style={{ flex:1, fontSize:13, color:td.done?COLORS.gray:COLORS.text,
                            textDecoration:td.done?"line-through":"none" }}>{td.text}</span>
                          <button onClick={() => removeTodo(tp.id, td.id)}
                            style={{ background:"none", border:"none", cursor:"pointer", color:COLORS.gray, fontSize:13 }}>✕</button>
                        </div>
                      ))}
                      <div style={{ display:"flex", gap:6, marginTop:4 }}>
                        <Input value={newTodo[tp.id+"common"]||""} onChange={v => setNewTodo(p => ({...p,[tp.id+"common"]:v}))}
                          placeholder="共通のやることを追加..." style={{ fontSize:12 }}/>
                        <Ghost onClick={() => addTodo(tp.id, newTodo[tp.id+"common"]||"", "")} color={COLORS.gray}>追加</Ghost>
                      </div>
                    </div>
                  )}
                </div>
              </div>
            )}
          </Card>
        );
      })}

      {past.length > 0 && (
        <>
          <SectionLabel>過去のテスト</SectionLabel>
          {past.slice(0,3).map(tp => (
            <Card key={tp.id} style={{ opacity: 0.6, padding: "10px 14px" }}>
              <div style={{ display: "flex", justifyContent: "space-between" }}>
                <div style={{ color: COLORS.text, fontWeight: 600, fontSize: 13 }}>{tp.name}</div>
                <div style={{ color: COLORS.gray, fontSize: 12 }}>{tp.date}</div>
              </div>
            </Card>
          ))}
        </>
      )}
    </div>
  );
}


// ══ SCHEDULE TAB ══
function ScheduleTab({ items, setItems, jukuItems, setJukuItems, teacherMode }) {
  const t = todayStr();
  const [viewMode, setViewMode] = useState("vertical");
  const [selDate, setSelDate] = useState(t);
  const [showIF, setShowIF] = useState(false);
  const [showJF, setShowJF] = useState(false);
  const [jf, setJf] = useState({ title:"", jukuType:"塾授業日", subject:"", date:t, startTime:"", endTime:"", pages:"", detail:"" });

  function addJuku() {
    if (!jf.title) return;
    setJukuItems(p => [...p, {...jf, id: Date.now()}]);
    setJf({ title:"", jukuType:"塾授業日", subject:"", date:t, startTime:"", endTime:"", pages:"", detail:"" });
    setShowJF(false);
  }

  const all = [
    ...items.map(it => ({...it, _src:"self"})),
    ...jukuItems.map(j => ({...j, _src:"juku", type:"塾配信", date: j.date || t})),
  ].sort((a,b) => {
    const da = a.date || "9999", db = b.date || "9999";
    if (da !== db) return da.localeCompare(db);
    return (a.startTime||"99:99").localeCompare(b.startTime||"99:99");
  });
  const upcoming = all.filter(it => (it.date || "") >= t);

  return (
    <div>
      <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", marginBottom: 12 }}>
        <div style={{ fontSize: 21, fontWeight: 800, color: COLORS.text }}>スケジュール</div>
        <ViewToggle value={viewMode} onChange={setViewMode}/>
      </div>

      {teacherMode && (
        showJF ? (
          <Card style={{ background: "#1a0d0d", border: `2px solid ${COLORS.red}55`, marginBottom: 12 }}>
            <div style={{ color: COLORS.red, fontSize: 13, fontWeight: 700, marginBottom: 10 }}>🔔 塾からのタスクを配信</div>
            <div style={{ display: "flex", flexDirection: "column", gap: 8 }}>
              <Input value={jf.title} onChange={v => setJf(p => ({...p, title: v}))} placeholder="タイトル"/>
              <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: 8 }}>
                <Select value={jf.jukuType} onChange={v => setJf(p => ({...p, jukuType: v}))}>
                  {Object.keys(JUKU_COLORS).map(k => <option key={k}>{k}</option>)}
                </Select>
                <Input value={jf.subject} onChange={v => setJf(p => ({...p, subject: v}))} placeholder="科目"/>
              </div>
              <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr 1fr", gap: 8 }}>
                <div>
                  <div style={{ color: COLORS.gray, fontSize: 11, marginBottom: 3 }}>配信日</div>
                  <Input type="date" value={jf.date} onChange={v => setJf(p => ({...p, date: v}))}/>
                </div>
                <div>
                  <div style={{ color: COLORS.gray, fontSize: 11, marginBottom: 3 }}>開始</div>
                  <Input type="time" value={jf.startTime} onChange={v => setJf(p => ({...p, startTime: v}))}/>
                </div>
                <div>
                  <div style={{ color: COLORS.gray, fontSize: 11, marginBottom: 3 }}>終了</div>
                  <Input type="time" value={jf.endTime} onChange={v => setJf(p => ({...p, endTime: v}))}/>
                </div>
              </div>
              <Textarea value={jf.detail} onChange={v => setJf(p => ({...p, detail: v}))} placeholder="詳細・指示内容" rows={2}/>
              <div style={{ display: "flex", gap: 8 }}>
                <Button onClick={addJuku} color={COLORS.red} style={{ flex: 1 }}>配信する</Button>
                <Ghost onClick={() => setShowJF(false)}>キャンセル</Ghost>
              </div>
            </div>
          </Card>
        ) : (
          <button onClick={() => setShowJF(true)} style={{ width: "100%", padding: "9px",
            background: "#1a0d0d", border: `2px dashed ${COLORS.red}55`, borderRadius: 12,
            color: COLORS.red, fontSize: 13, cursor: "pointer", marginBottom: 12 }}>
            🔔 塾からのタスクを生徒に配信する
          </button>
        )
      )}

      {viewMode === "vertical" && (
        <div>
          <div style={{ display: "flex", alignItems: "center", gap: 8, marginBottom: 10 }}>
            <button onClick={() => setSelDate(addDays(selDate, -1))} style={{ background: COLORS.card,
              border: `1px solid ${COLORS.border}`, borderRadius: 8, color: COLORS.text,
              padding: "6px 12px", cursor: "pointer" }}>◀</button>
            <div style={{ flex: 1, textAlign: "center" }}>
              <div style={{ color: COLORS.text, fontWeight: 800, fontSize: 14 }}>{fmtDate(selDate)}</div>
              {selDate === t && <div style={{ color: COLORS.accent, fontSize: 11, fontWeight: 700 }}>今日</div>}
            </div>
            <button onClick={() => setSelDate(addDays(selDate, 1))} style={{ background: COLORS.card,
              border: `1px solid ${COLORS.border}`, borderRadius: 8, color: COLORS.text,
              padding: "6px 12px", cursor: "pointer" }}>▶</button>
          </div>
          {selDate !== t && (
            <button onClick={() => setSelDate(t)} style={{ display: "block", margin: "0 auto 8px",
              padding: "4px 14px", borderRadius: 99, background: COLORS.accent+"22", color: COLORS.accent,
              border: `1px solid ${COLORS.accent}44`, fontSize: 11, cursor: "pointer", fontWeight: 700 }}>
              今日に戻る
            </button>
          )}
          <VerticalTimeline items={items} jukuItems={jukuItems} date={selDate}
            setItems={setItems} onAddItem={it => setItems(p => [...p, it])}/>
        </div>
      )}

      {viewMode === "list" && (
        <div>
          <SectionLabel>今後（{upcoming.length}件）</SectionLabel>
          {upcoming.length === 0 && <Card><div style={{ textAlign: "center", padding: 16, color: COLORS.gray, fontSize: 13 }}>登録された予定がありません</div></Card>}
          {upcoming.map(it => {
            const isJ = it._src === "juku";
            const cfg = ITEM_TYPES[it.type] || { color: COLORS.gray, icon: "📅" };
            const d = it.date || it.due;
            const diff = d ? Math.ceil((new Date(d) - new Date()) / 86400000) : null;
            return (
              <Card key={it._src+it.id} style={{ border: isJ ? `1px solid ${COLORS.red}44` : `1px solid ${COLORS.border}`, background: isJ ? "#1a0d0d" : COLORS.card }}>
                <div style={{ display: "flex", justifyContent: "space-between", alignItems: "flex-start" }}>
                  <div style={{ flex: 1, minWidth: 0 }}>
                    <div style={{ display: "flex", gap: 5, flexWrap: "wrap", marginBottom: 5 }}>
                      {isJ ? <Badge color={COLORS.red}>塾配信</Badge> : <Badge color={cfg.color}>{cfg.icon} {it.type}</Badge>}
                      {it.subject && <Badge color={COLORS.gray}>{it.subject}</Badge>}
                    </div>
                    <div style={{ color: COLORS.text, fontWeight: 600, fontSize: 14 }}>{it.title}</div>
                  </div>
                  <div style={{ display: "flex", flexDirection: "column", alignItems: "flex-end", gap: 4, marginLeft: 10 }}>
                    {diff !== null && (
                      <span style={{ color: diff === 0 ? COLORS.red : diff <= 2 ? COLORS.accent : COLORS.gray, fontSize: 12, fontWeight: 700, whiteSpace: "nowrap" }}>
                        {diff < 0 ? `${-diff}日前` : diff === 0 ? "今日" : diff === 1 ? "明日" : `${diff}日後`}
                      </span>
                    )}
                    {d && <span style={{ color: COLORS.gray, fontSize: 10 }}>{d}</span>}
                    {!isJ && (
                      <button onClick={() => setItems(p => p.filter(x => x.id !== it.id))}
                        style={{ background: "none", border: "none", cursor: "pointer", color: COLORS.gray, fontSize: 14, padding: 0 }}>✕</button>
                    )}
                  </div>
                </div>
              </Card>
            );
          })}
          {showIF
            ? <ItemForm onAdd={it => { setItems(p => [...p, it]); setShowIF(false); }} onCancel={() => setShowIF(false)} accentColor={COLORS.blue}/>
            : <button onClick={() => setShowIF(true)} style={{ width: "100%", padding: "11px",
                background: "transparent", border: `2px dashed ${COLORS.border}`, borderRadius: 13,
                color: COLORS.gray, fontSize: 13, cursor: "pointer", marginTop: 8 }}>
                ＋ やること・予定を追加
              </button>
          }
        </div>
      )}
    </div>
  );
}

// ══ PARENT VIEW ══
function ParentView({ items, jukuItems, lessons, jukuLogs, scores, sessions, points, onAward }) {
  const t = todayStr();
  const today = new Date();
  const [selDate, setSelDate] = useState(t);
  const [subTab, setSubTab] = useState("summary");

  const pubItems = items.filter(it => !isPrivate(it.type));
  const todayPub = pubItems.filter(it => it.date === t || (it.due === t && !it.date));
  const donePub = todayPub.filter(it => it.done).length;
  const todayStudy = sessions.filter(s => s.date === t).reduce((s,x) => s+x.duration, 0);
  const weekStudy = sessions.filter(s => s.date >= addDays(t,-6)).reduce((s,x) => s+x.duration, 0);
  const tests = pubItems.filter(it => ["テスト","定期テスト","模試"].includes(it.type) && !it.done && it.date >= t)
    .sort((a,b) => a.date.localeCompare(b.date)).slice(0,5);
  const totalPts = points.reduce((s,p) => s+p.amount, 0);

  return (
    <div>
      <div style={{ background: "linear-gradient(135deg,#1a0d2a,#0d1a20)",
        border: `1px solid ${COLORS.purple}44`, borderRadius: 16, padding: "16px", marginBottom: 14 }}>
        <div style={{ color: COLORS.purple, fontSize: 11, fontWeight: 700, marginBottom: 4 }}>👨‍👩‍👧 保護者ビュー</div>
        <div style={{ fontSize: 18, fontWeight: 800, color: COLORS.text, marginBottom: 2 }}>お子さんの学習状況</div>
        <div style={{ color: COLORS.gray, fontSize: 12 }}>{fmtDate(t)}現在</div>
        <div style={{ display: "flex", gap: 6, marginTop: 8 }}>
          <div style={{ background: "#1a0a0a", border: `1px solid ${COLORS.red}33`, borderRadius: 8, padding: "5px 10px", flex: 1, textAlign: "center" }}>
            <div style={{ color: COLORS.gray, fontSize: 10 }}>部活・遊び</div>
            <div style={{ color: COLORS.red, fontSize: 11, fontWeight: 700 }}>非表示</div>
          </div>
          <div style={{ background: "#0a1a0a", border: `1px solid ${COLORS.green}33`, borderRadius: 8, padding: "5px 10px", flex: 1, textAlign: "center" }}>
            <div style={{ color: COLORS.gray, fontSize: 10 }}>学習データ</div>
            <div style={{ color: COLORS.green, fontSize: 11, fontWeight: 700 }}>表示中</div>
          </div>
        </div>
      </div>

      <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: 8, marginBottom: 14 }}>
        {[
          ["今日のタスク", `${donePub}/${todayPub.length}件完了`, COLORS.green],
          ["今日の勉強", fmtSec(todayStudy), COLORS.blue],
          ["今週の勉強", fmtSec(weekStudy), COLORS.accent],
          ["ポイント合計", `${totalPts}pt`, COLORS.purple],
        ].map(([label, val, color]) => (
          <div key={label} style={{ background: COLORS.card, border: `1px solid ${COLORS.border}`, borderRadius: 12, padding: "11px 13px" }}>
            <div style={{ color: COLORS.gray, fontSize: 11, marginBottom: 3 }}>{label}</div>
            <div style={{ color, fontWeight: 800, fontSize: 15 }}>{val}</div>
          </div>
        ))}
      </div>

      <div style={{ display: "flex", background: COLORS.card2, borderRadius: 10, padding: 3, marginBottom: 14, gap: 1 }}>
        {[["summary","概要"],["schedule","予定"],["scores","点数"],["points","ポイント"]].map(([k,l]) => (
          <button key={k} onClick={() => setSubTab(k)} style={{ flex: 1, padding: "7px 4px", border: "none",
            borderRadius: 8, background: subTab === k ? COLORS.card : "transparent",
            color: subTab === k ? COLORS.text : COLORS.gray, fontSize: 11,
            fontWeight: subTab === k ? 700 : 400, cursor: "pointer" }}>{l}</button>
        ))}
      </div>

      {subTab === "summary" && (
        <div>
          {jukuLogs.slice(-3).reverse().map(j => (
            <Card key={j.id} style={{ background: "#1a0d20", border: `1px solid ${COLORS.purple}33` }}>
              <div style={{ display: "flex", justifyContent: "space-between", marginBottom: 6 }}>
                {j.subject && <Badge color={COLORS.purple}>{j.subject}</Badge>}
                <span style={{ color: COLORS.gray, fontSize: 11 }}>{j.date}</span>
              </div>
              {j.studied && <div style={{ marginBottom: 4 }}><span style={{ color: COLORS.gray, fontSize: 11, fontWeight: 700 }}>📌 </span><span style={{ color: COLORS.text, fontSize: 13 }}>{j.studied}</span></div>}
              {j.understood && <div style={{ marginBottom: 4 }}><span style={{ color: COLORS.green, fontSize: 11, fontWeight: 700 }}>✅ </span><span style={{ color: COLORS.text, fontSize: 13 }}>{j.understood}</span></div>}
              {j.unclear && (
                <div style={{ background: "#1a0d0d", borderRadius: 8, padding: "6px 10px", marginTop: 4 }}>
                  <span style={{ color: COLORS.red, fontSize: 11, fontWeight: 700 }}>❓ まだわからない：</span>
                  <span style={{ color: COLORS.text, fontSize: 13 }}>{j.unclear}</span>
                </div>
              )}
            </Card>
          ))}
          {tests.length > 0 && (
            <>
              <SectionLabel>📝 今後のテスト</SectionLabel>
              {tests.map(it => {
                const diff = Math.ceil((new Date(it.date) - new Date()) / 86400000);
                return (
                  <Card key={it.id} style={{ padding: "10px 14px" }}>
                    <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center" }}>
                      <div>
                        <div style={{ color: COLORS.text, fontWeight: 600, fontSize: 14 }}>{it.title}</div>
                        <div style={{ color: COLORS.gray, fontSize: 12 }}>{it.date}</div>
                      </div>
                      <span style={{ color: diff <= 3 ? COLORS.red : diff <= 7 ? COLORS.accent : COLORS.gray, fontWeight: 700, fontSize: 14 }}>
                        {diff === 0 ? "今日" : diff === 1 ? "明日" : `あと${diff}日`}
                      </span>
                    </div>
                  </Card>
                );
              })}
            </>
          )}
          {jukuLogs.length === 0 && tests.length === 0 && (
            <Card><div style={{ textAlign: "center", padding: 16, color: COLORS.gray, fontSize: 13 }}>学習データがまだありません</div></Card>
          )}
        </div>
      )}

      {subTab === "schedule" && (
        <div>
          <div style={{ display: "flex", alignItems: "center", gap: 8, marginBottom: 10 }}>
            <button onClick={() => setSelDate(addDays(selDate,-1))} style={{ background: COLORS.card, border: `1px solid ${COLORS.border}`, borderRadius: 8, color: COLORS.text, padding: "6px 12px", cursor: "pointer" }}>◀</button>
            <div style={{ flex: 1, textAlign: "center" }}>
              <div style={{ color: COLORS.text, fontWeight: 800, fontSize: 14 }}>{fmtDate(selDate)}</div>
              {selDate === t && <div style={{ color: COLORS.accent, fontSize: 11, fontWeight: 700 }}>今日</div>}
            </div>
            <button onClick={() => setSelDate(addDays(selDate,1))} style={{ background: COLORS.card, border: `1px solid ${COLORS.border}`, borderRadius: 8, color: COLORS.text, padding: "6px 12px", cursor: "pointer" }}>▶</button>
          </div>
          <VerticalTimeline items={pubItems} jukuItems={jukuItems} date={selDate} readOnly={true}/>
        </div>
      )}

      {subTab === "scores" && (
        <div>
          {scores.length === 0 && <Card><div style={{ textAlign: "center", padding: 20, color: COLORS.gray, fontSize: 13 }}>テストの記録がまだありません</div></Card>}
          {[...new Set(scores.map(s => s.subject))].map((subj, si) => {
            const ss = scores.filter(s => s.subject === subj).sort((a,b) => a.date.localeCompare(b.date));
            const latest = ss[ss.length-1];
            const color = SCORE_COLORS[si % SCORE_COLORS.length];
            const avg = ss.reduce((s,x) => s+(parseInt(x.score)/parseInt(x.maxScore)*100), 0) / ss.length;
            return (
              <Card key={subj}>
                <div style={{ display: "flex", justifyContent: "space-between", marginBottom: 8 }}>
                  <div>
                    <div style={{ color, fontWeight: 800, fontSize: 15 }}>{subj}</div>
                    <div style={{ color: COLORS.gray, fontSize: 11 }}>平均 {avg.toFixed(1)}%</div>
                  </div>
                  <div style={{ textAlign: "right" }}>
                    <div style={{ color: COLORS.text, fontWeight: 800, fontSize: 20 }}>{latest.score}<span style={{ color: COLORS.gray, fontSize: 12 }}>/{latest.maxScore}</span></div>
                    <div style={{ color: COLORS.gray, fontSize: 10 }}>{latest.date}</div>
                  </div>
                </div>
                <div style={{ display: "flex", gap: 4, flexWrap: "wrap" }}>
                  {ss.slice(-4).map(s => <Badge key={s.id} color={color}>{s.score}点</Badge>)}
                </div>
              </Card>
            );
          })}
        </div>
      )}

      {subTab === "points" && <PointsPanel points={points} onAward={onAward} giverRole="保護者"/>}
    </div>
  );
}

// ══ TIMER TAB ══
function TimerTab({ sessions, setSessions }) {
  const [running, setRunning] = useState(false);
  const [elapsed, setElapsed] = useState(0);
  const [subject, setSubject] = useState("");
  const [startedAt, setStartedAt] = useState(null);
  const [switches, setSwitches] = useState([]);
  const [warning, setWarning] = useState(null);
  const [paused, setPaused] = useState(false);
  const hiddenAt = useRef(null);
  const interval = useRef(null);
  const wakeLock = useRef(null);
  const t = todayStr();

  useEffect(() => {
    if (running && !paused) { interval.current = setInterval(() => setElapsed(p => p+1), 1000); }
    else clearInterval(interval.current);
    return () => clearInterval(interval.current);
  }, [running, paused]);

  useEffect(() => {
    function onVis() {
      if (!running) return;
      if (document.hidden) { hiddenAt.current = Date.now(); }
      else if (hiddenAt.current) {
        const away = Math.round((Date.now() - hiddenAt.current) / 1000);
        setSwitches(p => [...p, {at: new Date().toLocaleTimeString("ja-JP"), away}]);
        setWarning(away); hiddenAt.current = null;
        setTimeout(() => setWarning(null), 5000);
      }
    }
    document.addEventListener("visibilitychange", onVis);
    return () => document.removeEventListener("visibilitychange", onVis);
  }, [running]);

  async function start() {
    setElapsed(0); setSwitches([]); setWarning(null);
    setStartedAt(new Date()); setRunning(true); setPaused(false);
    try { await document.documentElement.requestFullscreen(); } catch(e) {}
    try { if ("wakeLock" in navigator) wakeLock.current = await navigator.wakeLock.request("screen"); } catch(e) {}
  }
  function finish() {
    setRunning(false); setPaused(false);
    setSessions(p => [...p, { id: Date.now(), date: t, subject: subject || "（科目なし）",
      startTime: startedAt ? startedAt.toLocaleTimeString("ja-JP") : "", duration: elapsed,
      switches: switches.length, switchLog: switches }]);
    setElapsed(0); setSwitches([]);
    try { if (document.fullscreenElement) document.exitFullscreen(); } catch(e) {}
    try { if (wakeLock.current) { wakeLock.current.release(); wakeLock.current = null; } } catch(e) {}
  }

  const todayTotal = sessions.filter(s => s.date === t).reduce((s,x) => s+x.duration, 0);
  const byDate = sessions.reduce((acc,s) => { if (!acc[s.date]) acc[s.date]=[]; acc[s.date].push(s); return acc; }, {});
  const pastSubjects = [...new Set(sessions.map(s => s.subject).filter(Boolean))];

  return (
    <div>
      {warning !== null && (
        <div style={{ position: "fixed", top: 68, left: "50%", transform: "translateX(-50%)",
          background: COLORS.red, color: "#fff", borderRadius: 12, padding: "10px 18px", zIndex: 200,
          fontSize: 13, fontWeight: 700, textAlign: "center", minWidth: 200 }}>
          ⚠ {warning}秒間離れていました<br/>
          <span style={{ fontSize: 11, fontWeight: 400 }}>集中して続けよう！</span>
        </div>
      )}
      <div style={{ fontSize: 21, fontWeight: 800, color: COLORS.text, marginBottom: 14 }}>勉強タイマー</div>
      <Card style={{ padding: "12px 16px" }}>
        <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center" }}>
          <div>
            <div style={{ color: COLORS.gray, fontSize: 12 }}>今日の合計</div>
            <div style={{ color: COLORS.accent, fontSize: 28, fontWeight: 800 }}>{fmtSec(todayTotal)}</div>
          </div>
          <div style={{ textAlign: "right" }}>
            <div style={{ color: COLORS.gray, fontSize: 12 }}>セッション数</div>
            <div style={{ color: COLORS.text, fontSize: 22, fontWeight: 800 }}>{sessions.filter(s => s.date === t).length}回</div>
          </div>
        </div>
      </Card>
      <Card style={{ padding: "24px 20px", textAlign: "center",
        background: running ? (paused ? "#1a1a0d" : "#0d1a0d") : COLORS.card,
        border: `2px solid ${running ? (paused ? COLORS.accent : COLORS.green) : COLORS.border}` }}>
        {!running && (
          <div style={{ marginBottom: 16 }}>
            <div style={{ color: COLORS.gray, fontSize: 12, marginBottom: 6 }}>何を勉強しますか？</div>
            <Input value={subject} onChange={setSubject} placeholder="例：数学、英語" style={{ textAlign: "center" }}/>
            {pastSubjects.length > 0 && (
              <div style={{ display: "flex", gap: 5, justifyContent: "center", flexWrap: "wrap", marginTop: 7 }}>
                {pastSubjects.slice(0,4).map(s => (
                  <button key={s} onClick={() => setSubject(s)}
                    style={{ padding: "4px 10px", borderRadius: 99, fontSize: 11, cursor: "pointer",
                      background: COLORS.card2, border: `1px solid ${COLORS.border}`, color: COLORS.gray }}>{s}</button>
                ))}
              </div>
            )}
          </div>
        )}
        <div style={{ fontSize: running ? 72 : 56, fontWeight: 800, lineHeight: 1,
          color: running ? (paused ? COLORS.accent : COLORS.green) : COLORS.gray,
          fontVariantNumeric: "tabular-nums", letterSpacing: -2, marginBottom: 14 }}>
          {fmtSec(elapsed)}
        </div>
        {running && (
          <div style={{ marginBottom: 12, display: "flex", gap: 5, justifyContent: "center", flexWrap: "wrap" }}>
            {subject && <Badge color={COLORS.green}>{subject}</Badge>}
            {paused && <Badge color={COLORS.accent}>⏸ 一時停止中</Badge>}
            {switches.length > 0 && <Badge color={COLORS.red}>他アプリ{switches.length}回</Badge>}
          </div>
        )}
        {!running
          ? <Button onClick={start} color={COLORS.green} style={{ padding: "13px 48px", fontSize: 16, borderRadius: 12 }}>▶ スタート</Button>
          : (
            <div style={{ display: "flex", gap: 10, justifyContent: "center" }}>
              <button onClick={() => setPaused(p => !p)} style={{ padding: "10px 22px",
                border: `2px solid ${COLORS.accent}`, borderRadius: 10, background: "transparent",
                color: COLORS.accent, fontSize: 13, fontWeight: 700, cursor: "pointer" }}>
                {paused ? "▶ 再開" : "⏸ 一時停止"}
              </button>
              <Button onClick={finish} color={COLORS.red} style={{ padding: "10px 22px", fontSize: 13 }}>■ 終了・記録</Button>
            </div>
          )
        }
        <div style={{ marginTop: 10, color: COLORS.gray, fontSize: 11, lineHeight: 1.7 }}>
          {running ? "💡 他アプリへの移動は記録されます" : "⚡ スタートするとフルスクリーン+スリープ防止"}
        </div>
      </Card>
      {Object.keys(byDate).length > 0 && (
        <>
          <SectionLabel>勉強記録</SectionLabel>
          {Object.entries(byDate).sort((a,b) => b[0].localeCompare(a[0])).slice(0,7).map(([date, ss]) => {
            const total = ss.reduce((s,x) => s+x.duration, 0);
            return (
              <Card key={date} style={{ padding: "11px 14px" }}>
                <div style={{ display: "flex", justifyContent: "space-between", marginBottom: 6 }}>
                  <span style={{ color: COLORS.gray, fontSize: 12 }}>{date}</span>
                  <span style={{ color: COLORS.accent, fontWeight: 800 }}>{fmtSec(total)}</span>
                </div>
                <div style={{ background: COLORS.card2, borderRadius: 99, height: 4, overflow: "hidden", marginBottom: 5 }}>
                  <div style={{ height: "100%", borderRadius: 99,
                    background: `linear-gradient(90deg,${COLORS.green},${COLORS.blue})`,
                    width: `${Math.min(100, (total/7200)*100)}%` }}/>
                </div>
                {ss.map(s => (
                  <div key={s.id} style={{ display: "flex", justifyContent: "space-between", padding: "3px 0",
                    borderTop: `1px solid ${COLORS.border}`, fontSize: 12 }}>
                    <div style={{ display: "flex", gap: 5, alignItems: "center" }}>
                      <span style={{ color: COLORS.text, fontWeight: 600 }}>{s.subject}</span>
                      {s.switches > 0 && <Badge color={COLORS.red}>{s.switches}回離席</Badge>}
                    </div>
                    <span style={{ color: COLORS.blue, fontWeight: 700 }}>{fmtSec(s.duration)}</span>
                  </div>
                ))}
              </Card>
            );
          })}
        </>
      )}
    </div>
  );
}

// ══ RECORDS TAB ══
function RecordsTab({ lessons, jukuLogs, scores, setScores }) {
  const [sub, setSub] = useState("lesson");
  const [showSF, setShowSF] = useState(false);
  const [sf, setSf] = useState({ subject:"", type:"小テスト", score:"", maxScore:"100", date:"" });
  const [filter, setFilter] = useState("すべて");

  const allSubjects = [...new Set([...lessons.map(l=>l.subject),...jukuLogs.map(j=>j.subject)].filter(Boolean))];
  const bySubject = scores.reduce((acc,s) => { if (!acc[s.subject]) acc[s.subject]=[]; acc[s.subject].push(s); return acc; }, {});
  const typeColors = { 小テスト: COLORS.accent, 定期テスト: COLORS.red, 模試: COLORS.purple };

  function addScore() {
    if (!sf.subject || !sf.score) return;
    setScores(p => [...p, {...sf, id: Date.now()}]);
    setSf({ subject:"", type:"小テスト", score:"", maxScore:"100", date:"" });
    setShowSF(false);
  }

  const filteredLogs = filter === "すべて"
    ? [...lessons, ...jukuLogs].sort((a,b) => (b.date||"").localeCompare(a.date||""))
    : [...lessons.filter(l => l.subject === filter), ...jukuLogs.filter(j => j.subject === filter)]
        .sort((a,b) => (b.date||"").localeCompare(a.date||""));

  return (
    <div>
      <div style={{ fontSize: 21, fontWeight: 800, color: COLORS.text, marginBottom: 14 }}>記録</div>
      <div style={{ display: "flex", background: COLORS.card2, borderRadius: 10, padding: 3, marginBottom: 14 }}>
        {[["lesson","📓 授業記録"],["score","📊 テスト記録"]].map(([k,l]) => (
          <button key={k} onClick={() => setSub(k)} style={{ flex: 1, padding: "8px", border: "none",
            borderRadius: 8, background: sub === k ? COLORS.card : "transparent",
            color: sub === k ? COLORS.text : COLORS.gray, fontSize: 12,
            fontWeight: sub === k ? 700 : 400, cursor: "pointer" }}>{l}</button>
        ))}
      </div>

      {sub === "lesson" && (
        <div>
          {allSubjects.length > 0 && (
            <div style={{ display: "flex", gap: 5, flexWrap: "wrap", marginBottom: 10 }}>
              {["すべて", ...allSubjects].map(s => (
                <button key={s} onClick={() => setFilter(s)} style={{ padding: "3px 9px", borderRadius: 99,
                  fontSize: 11, fontWeight: 700, cursor: "pointer",
                  border: `1px solid ${filter === s ? COLORS.accent : COLORS.border}`,
                  background: filter === s ? COLORS.accent+"22" : "transparent",
                  color: filter === s ? COLORS.accent : COLORS.gray }}>{s}</button>
              ))}
            </div>
          )}
          {filteredLogs.length === 0 && <Card><div style={{ textAlign: "center", padding: 16, color: COLORS.gray, fontSize: 13 }}>記録がありません</div></Card>}
          {filteredLogs.map((l, i) => {
            const isLesson = 'tbPages' in l;
            return (
              <Card key={i} style={{ background: isLesson ? "#0d1a20" : "#1a0d20",
                border: `1px solid ${isLesson ? COLORS.blue : COLORS.purple}33` }}>
                <div style={{ display: "flex", gap: 5, flexWrap: "wrap", marginBottom: 6 }}>
                  <Badge color={isLesson ? COLORS.blue : COLORS.purple}>{l.subject}</Badge>
                  {l.unit && <Badge color={COLORS.gray}>{l.unit}</Badge>}
                  <Badge color={COLORS.gray}>{l.date}</Badge>
                  {isLesson ? <Badge color={COLORS.gray}>授業</Badge> : <Badge color={COLORS.purple}>塾</Badge>}
                </div>
                {l.content && <div style={{ color: COLORS.text, fontSize: 13, lineHeight: 1.6 }}>{l.content}</div>}
                {l.studied && <div style={{ color: COLORS.text, fontSize: 13 }}>{l.studied}</div>}
                {l.unclear && <div style={{ color: COLORS.red, fontSize: 12, marginTop: 4 }}>❓ {l.unclear}</div>}
              </Card>
            );
          })}
        </div>
      )}

      {sub === "score" && (
        <div>
          {Object.keys(bySubject).length === 0 && !showSF && (
            <Card><div style={{ textAlign: "center", padding: 20, color: COLORS.gray, fontSize: 13 }}>テストの点数を記録しよう</div></Card>
          )}
          {Object.entries(bySubject).map(([subj, ss], si) => {
            const color = SCORE_COLORS[si % SCORE_COLORS.length];
            const latest = ss[ss.length-1];
            return (
              <Card key={subj}>
                <div style={{ display: "flex", justifyContent: "space-between", marginBottom: 8 }}>
                  <div style={{ color, fontWeight: 800, fontSize: 15 }}>{subj}</div>
                  <div style={{ color: COLORS.text, fontWeight: 800, fontSize: 20 }}>
                    {latest.score}<span style={{ color: COLORS.gray, fontSize: 12 }}>/{latest.maxScore}</span>
                  </div>
                </div>
                <div style={{ display: "flex", gap: 5, flexWrap: "wrap" }}>
                  {ss.map(s => (
                    <div key={s.id} style={{ background: COLORS.card2, borderRadius: 8, padding: "4px 10px", fontSize: 12 }}>
                      <span style={{ color, fontWeight: 700 }}>{s.score}点</span>
                      <span style={{ color: COLORS.gray }}> /{s.maxScore} · {s.date}</span>
                    </div>
                  ))}
                </div>
              </Card>
            );
          })}
          {showSF && (
            <Card style={{ background: COLORS.card2, border: `1px solid ${COLORS.purple}44` }}>
              <div style={{ display: "flex", flexDirection: "column", gap: 8 }}>
                <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: 8 }}>
                  <Input value={sf.subject} onChange={v => setSf(p => ({...p, subject: v}))} placeholder="科目"/>
                  <Select value={sf.type} onChange={v => setSf(p => ({...p, type: v}))}>
                    {["小テスト","定期テスト","模試"].map(k => <option key={k}>{k}</option>)}
                  </Select>
                </div>
                <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr 1fr", gap: 8 }}>
                  <div>
                    <div style={{ color: COLORS.gray, fontSize: 11, marginBottom: 3 }}>点数</div>
                    <Input type="number" value={sf.score} onChange={v => setSf(p => ({...p, score: v}))} placeholder="85"/>
                  </div>
                  <div>
                    <div style={{ color: COLORS.gray, fontSize: 11, marginBottom: 3 }}>満点</div>
                    <Input type="number" value={sf.maxScore} onChange={v => setSf(p => ({...p, maxScore: v}))} placeholder="100"/>
                  </div>
                  <div>
                    <div style={{ color: COLORS.gray, fontSize: 11, marginBottom: 3 }}>日付</div>
                    <Input type="date" value={sf.date} onChange={v => setSf(p => ({...p, date: v}))}/>
                  </div>
                </div>
                <div style={{ display: "flex", gap: 8 }}>
                  <Button onClick={addScore} color={COLORS.purple} style={{ flex: 1 }}>記録</Button>
                  <Ghost onClick={() => setShowSF(false)}>キャンセル</Ghost>
                </div>
              </div>
            </Card>
          )}
          <button onClick={() => setShowSF(true)} style={{ width: "100%", padding: "11px",
            background: "transparent", border: `2px dashed ${COLORS.border}`, borderRadius: 13,
            color: COLORS.gray, fontSize: 13, cursor: "pointer" }}>
            ＋ 点数を記録
          </button>
        </div>
      )}
    </div>
  );
}

// ══ REFLECTION TAB ══
function ReflectionTab({ reflections, setReflections, items, jukuItems, jukuLogs, sessions, points }) {
  const [showForm, setShowForm] = useState(false);
  const [showPrint, setShowPrint] = useState(false);
  const [answers, setAnswers] = useState(REFLECT_QS.map(() => ""));
  const [goal, setGoal] = useState("");
  const [aiMsg, setAiMsg] = useState("");
  const [printContent, setPrintContent] = useState("");
  const [loadingAI, setLoadingAI] = useState(false);
  const [loadingPrint, setLoadingPrint] = useState(false);
  const today = new Date();
  const t = todayStr();
  const weekLabel = `${today.getFullYear()}/${today.getMonth()+1}/${today.getDate()}週`;

  async function getAI() {
    if (answers.filter(a => a.trim()).length < 2) { alert("最低2問答えてから送信してください"); return; }
    setLoadingAI(true); setAiMsg("");
    try {
      const prompt = REFLECT_QS.map((q,i) => `Q: ${q}\nA: ${answers[i]||"（未回答）"}`).join("\n\n") + (goal ? `\n目標: ${goal}` : "");
      const res = await fetch("https://api.anthropic.com/v1/messages", {
        method: "POST", headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ model: "claude-sonnet-4-20250514", max_tokens: 500,
          messages: [{ role: "user", content: `中高生の学習コーチとして返答。答えを教えない。問いかけで思考を深める。良い点は具体的に。改善点は問いかけ形式。最後に来週試してほしいこと1つ。200文字以内。\n振り返り:\n${prompt}` }] }),
      });
      const d = await res.json();
      setAiMsg(d.content && d.content[0] ? d.content[0].text : "取得できませんでした");
    } catch(e) { setAiMsg("エラーが発生しました"); }
    setLoadingAI(false);
  }

  async function genPrint() {
    setLoadingPrint(true); setPrintContent(""); setShowPrint(true);
    try {
      const pending = items.filter(it => !it.done && !isPrivate(it.type)).slice(0,8)
        .map(it => `・${it.title}${it.due ? ` (期限:${it.due})` : ""}${it.pages ? ` [${it.pages}p]` : ""}`).join("\n");
      const unclear = jukuLogs.filter(j => j.unclear).slice(-4)
        .map(j => `・${j.subject||""}：${j.unclear}`).join("\n");
      const tests = items.filter(it => ["テスト","定期テスト","模試"].includes(it.type) && !it.done && it.date >= t).slice(0,4)
        .map(it => `・${it.title}（${it.date}）`).join("\n");
      const studyTime = sessions.filter(s => s.date >= addDays(t,-6)).reduce((s,x) => s+x.duration, 0);
      const totalPts = points.reduce((s,p) => s+p.amount, 0);
      const res = await fetch("https://api.anthropic.com/v1/messages", {
        method: "POST", headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ model: "claude-sonnet-4-20250514", max_tokens: 700,
          messages: [{ role: "user", content: `以下の学習データから「今週手帳に書き出すと良いこと」をまとめてください。形式：手帳に手書きするためのシンプルなリスト。カテゴリ：①やること（優先順位高い順）②復習すること③今後の重要な予定。各カテゴリ最大5件。装飾なし本文のみ。\nデータ:\n未完了:${pending||"なし"}\nわからなかった:${unclear||"なし"}\n今後のテスト:${tests||"なし"}\n今週の勉強時間:${fmtSec(studyTime)}\n累計ポイント:${totalPts}pt` }] }),
      });
      const d = await res.json();
      setPrintContent(d.content && d.content[0] ? d.content[0].text : "取得できませんでした");
    } catch(e) { setPrintContent("エラーが発生しました"); }
    setLoadingPrint(false);
  }

  function saveReflection() {
    if (!answers.filter(a => a.trim()).length) return;
    setReflections(p => [{
      id: Date.now(), week: weekLabel, answers, goal, aiMsg,
      date: today.toISOString().slice(0,10),
    }, ...p]);
    setAnswers(REFLECT_QS.map(() => "")); setGoal(""); setAiMsg(""); setShowForm(false);
  }

  return (
    <div>
      <div style={{ fontSize: 21, fontWeight: 800, color: COLORS.text, marginBottom: 4 }}>振り返り</div>
      <div style={{ color: COLORS.gray, fontSize: 12, marginBottom: 14 }}>毎週末に自分の勉強を振り返ろう</div>

      <PointsPanel points={points} compact={true}/>

      <Card style={{ background: "#0d1a14", border: `1px solid ${COLORS.green}44`, marginBottom: 14 }}>
        <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center" }}>
          <div>
            <div style={{ color: COLORS.green, fontWeight: 700, fontSize: 14 }}>📄 今週の手帳書き出し</div>
            <div style={{ color: COLORS.gray, fontSize: 11, marginTop: 2 }}>AIが今週書き出すべきことをまとめます</div>
          </div>
          <Button onClick={genPrint} color={COLORS.green} disabled={loadingPrint}>{loadingPrint ? "生成中..." : "まとめる"}</Button>
        </div>
        {showPrint && (
          <div style={{ marginTop: 12, borderTop: `1px solid ${COLORS.border}`, paddingTop: 12 }}>
            {loadingPrint
              ? <div style={{ color: COLORS.gray, fontSize: 13, textAlign: "center" }}>まとめています...</div>
              : (
                <>
                  <div style={{ color: COLORS.green, fontSize: 11, fontWeight: 700, marginBottom: 8 }}>
                    ✍ 手帳に書き出そう（{today.getMonth()+1}/{today.getDate()}週）
                  </div>
                  <pre style={{ color: COLORS.text, fontSize: 13, lineHeight: 1.8, whiteSpace: "pre-wrap", fontFamily: "inherit", margin: 0 }}>{printContent}</pre>
                  <div style={{ marginTop: 8, padding: "7px 10px", background: "#1a2a1a", borderRadius: 8 }}>
                    <div style={{ color: COLORS.gray, fontSize: 11 }}>💡 この内容をノートに書いたら、来週の計画を自分で立てよう</div>
                  </div>
                </>
              )
            }
          </div>
        )}
      </Card>

      {!showForm ? (
        <>
          {reflections.length === 0 && (
            <Card><div style={{ textAlign: "center", padding: 24 }}>
              <div style={{ fontSize: 28, marginBottom: 6 }}>✍️</div>
              <div style={{ color: COLORS.gray, fontSize: 13 }}>振り返りを記録しよう</div>
            </div></Card>
          )}
          {reflections.slice(0,4).map(r => (
            <Card key={r.id}>
              <div style={{ display: "flex", justifyContent: "space-between", marginBottom: 8 }}>
                <div style={{ color: COLORS.accent, fontWeight: 700, fontSize: 13 }}>{r.week}</div>
                <div style={{ color: COLORS.gray, fontSize: 11 }}>{r.date}</div>
              </div>
              {r.goal && (
                <div style={{ background: COLORS.card2, borderRadius: 8, padding: "7px 10px", marginBottom: 8 }}>
                  <div style={{ color: COLORS.gray, fontSize: 11 }}>来週の目標</div>
                  <div style={{ color: COLORS.text, fontSize: 13 }}>{r.goal}</div>
                </div>
              )}
              {r.aiMsg && (
                <div style={{ background: "#0d1a2a", border: `1px solid ${COLORS.blue}33`, borderRadius: 8, padding: "8px 11px" }}>
                  <div style={{ color: COLORS.blue, fontSize: 11, fontWeight: 700, marginBottom: 4 }}>🤖 コーチより</div>
                  <div style={{ color: COLORS.text, fontSize: 13, lineHeight: 1.6 }}>{r.aiMsg}</div>
                </div>
              )}
            </Card>
          ))}
          <Button onClick={() => setShowForm(true)} style={{ width: "100%", marginTop: 4 }}>今週の振り返りを書く</Button>
        </>
      ) : (
        <div>
          <div style={{ color: COLORS.gray, fontSize: 12, marginBottom: 12 }}>正直に、自分の言葉で書こう。</div>
          {REFLECT_QS.map((q, i) => (
            <Card key={i}>
              <div style={{ color: COLORS.blue, fontSize: 12, fontWeight: 700, marginBottom: 8 }}>Q{i+1}. {q}</div>
              <Textarea value={answers[i]} onChange={v => { const n=[...answers]; n[i]=v; setAnswers(n); }} placeholder="自分の言葉で..." rows={3}/>
            </Card>
          ))}
          <Card>
            <div style={{ color: COLORS.accent, fontSize: 12, fontWeight: 700, marginBottom: 8 }}>🎯 来週の自分への目標</div>
            <Textarea value={goal} onChange={setGoal} placeholder="例：数学を毎日30分、ゲームの前に必ずやる" rows={2}/>
          </Card>
          {aiMsg && (
            <Card style={{ background: "#0d1a2a", border: `1px solid ${COLORS.blue}44` }}>
              <div style={{ color: COLORS.blue, fontSize: 11, fontWeight: 700, marginBottom: 6 }}>🤖 コーチからの問いかけ</div>
              <div style={{ color: COLORS.text, fontSize: 13, lineHeight: 1.7 }}>{aiMsg}</div>
            </Card>
          )}
          <div style={{ display: "flex", flexDirection: "column", gap: 8, marginTop: 4 }}>
            <Button onClick={getAI} color={COLORS.blue} disabled={loadingAI}>
              {loadingAI ? "読んでいます..." : "🤖 コーチに問いかけてもらう"}
            </Button>
            <div style={{ display: "flex", gap: 8 }}>
              <Button onClick={saveReflection} style={{ flex: 1 }}>保存する</Button>
              <Ghost onClick={() => setShowForm(false)}>キャンセル</Ghost>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}

// ══ MAIN APP ══
export default function App() {
  const [students, setStudents] = useState([]);
  const [currentStudent, setCurrentStudent] = useState(null);
  const [loaded, setLoaded] = useState(false);

  const [mode, setMode] = useState("student");
  const [tab, setTab] = useState("today");
  const [showModeModal, setShowModeModal] = useState(false);

  // Per-student data
  const [items, setItems] = useState([]);
  const [jukuItems, setJukuItems] = useState([]);
  const [lessons, setLessons] = useState([]);
  const [jukuLogs, setJukuLogs] = useState([]);
  const [scores, setScores] = useState([]);
  const [sessions, setSessions] = useState([]);
  const [reflections, setReflections] = useState([]);
  const [points, setPoints] = useState([]);
  const [testPlans, setTestPlans] = useState([]);

  // Load students list
  useEffect(() => {
    const s = storeLoad("sp7_students", []);
    const cs = storeLoad("sp7_current_student", null);
    setStudents(s);
    if (cs && s.find(st => st.id === cs.id)) setCurrentStudent(cs);
    setLoaded(true);
  }, []);

  // Load student data when currentStudent changes
  useEffect(() => {
    if (!currentStudent) return;
    const id = currentStudent.id;
    setItems(storeLoad(`sp7_items_${id}`, []));
    setJukuItems(storeLoad(`sp7_juku_${id}`, []));
    setLessons(storeLoad(`sp7_lessons_${id}`, []));
    setJukuLogs(storeLoad(`sp7_jlogs_${id}`, []));
    setScores(storeLoad(`sp7_scores_${id}`, []));
    setSessions(storeLoad(`sp7_sessions_${id}`, []));
    setReflections(storeLoad(`sp7_reflect_${id}`, []));
    setPoints(storeLoad(`sp7_points_${id}`, []));
    setTestPlans(storeLoad(`sp7_tests_${id}`, []));
  }, [currentStudent]);

  // Save student data
  useEffect(() => { if (currentStudent) storeSave(`sp7_items_${currentStudent.id}`, items); }, [items]);
  useEffect(() => { if (currentStudent) storeSave(`sp7_juku_${currentStudent.id}`, jukuItems); }, [jukuItems]);
  useEffect(() => { if (currentStudent) storeSave(`sp7_lessons_${currentStudent.id}`, lessons); }, [lessons]);
  useEffect(() => { if (currentStudent) storeSave(`sp7_jlogs_${currentStudent.id}`, jukuLogs); }, [jukuLogs]);
  useEffect(() => { if (currentStudent) storeSave(`sp7_scores_${currentStudent.id}`, scores); }, [scores]);
  useEffect(() => { if (currentStudent) storeSave(`sp7_sessions_${currentStudent.id}`, sessions); }, [sessions]);
  useEffect(() => { if (currentStudent) storeSave(`sp7_reflect_${currentStudent.id}`, reflections); }, [reflections]);
  useEffect(() => { if (currentStudent) storeSave(`sp7_points_${currentStudent.id}`, points); }, [points]);
  useEffect(() => { if (currentStudent) storeSave(`sp7_tests_${currentStudent.id}`, testPlans); }, [testPlans]);

  function selectStudent(s) {
    setCurrentStudent(s);
    storeSave("sp7_current_student", s);
    setMode("student"); setTab("today");
  }

  function addStudent(name) {
    const s = { id: Date.now(), name };
    const updated = [...students, s];
    setStudents(updated);
    storeSave("sp7_students", updated);
    selectStudent(s);
  }

  function switchStudent() {
    setCurrentStudent(null);
    storeSave("sp7_current_student", null);
    setMode("student");
  }

  function awardPoint(amount, reason, role) {
    setPoints(p => [...p, { id: Date.now(), amount, reason, role, date: todayStr() }]);
  }

  if (!loaded) {
    return (
      <div style={{ minHeight: "100vh", background: COLORS.bg, display: "flex", alignItems: "center", justifyContent: "center" }}>
        <div style={{ color: COLORS.gray, fontSize: 14 }}>読み込み中...</div>
      </div>
    );
  }

  if (!currentStudent) {
    return <StudentSelect students={students} onSelect={selectStudent} onAdd={addStudent}/>;
  }

  const MODES = {
    student: { label: "👤 生徒", color: COLORS.blue },
    teacher: { label: "📋 先生", color: COLORS.red },
    parent:  { label: "👨‍👩‍👧 保護者", color: COLORS.purple },
  };
  const mc = MODES[mode];

  const TABS = [
    { id: "today",    label: "今日",    icon: "🏠" },
    { id: "test",     label: "テスト",  icon: "📝" },
    { id: "schedule", label: "予定",    icon: "📅" },
    { id: "timer",    label: "タイマー",icon: "⏱" },
    { id: "records",  label: "記録",    icon: "📊" },
    { id: "reflect",  label: "振り返り",icon: "✍️" },
  ];

  return (
    <div style={{ background: COLORS.bg, minHeight: "100vh",
      fontFamily: "'Hiragino Kaku Gothic ProN','Noto Sans JP',sans-serif", color: COLORS.text }}>

      {/* Top bar */}
      <div style={{ background: COLORS.card, borderBottom: `1px solid ${COLORS.border}`,
        padding: "8px 13px", display: "flex", alignItems: "center", justifyContent: "space-between",
        position: "sticky", top: 0, zIndex: 10 }}>
        <div style={{ display: "flex", alignItems: "center", gap: 9 }}>
          <div style={{ width: 30, height: 30, borderRadius: 8, background: COLORS.accent,
            display: "flex", alignItems: "center", justifyContent: "center", fontSize: 16 }}>📖</div>
          <div>
            <div style={{ fontWeight: 800, fontSize: 13, color: COLORS.text }}>StudyPlanner</div>
            <button onClick={switchStudent} style={{ background: "none", border: "none", cursor: "pointer",
              color: COLORS.gray, fontSize: 10, padding: 0, textAlign: "left" }}>
              👤 {currentStudent.name} ▼
            </button>
          </div>
        </div>
        <button onClick={() => setShowModeModal(true)}
          style={{ padding: "5px 12px", borderRadius: 8, fontSize: 11, fontWeight: 700, cursor: "pointer",
            border: `1px solid ${mc.color}55`, background: mc.color+"22", color: mc.color }}>
          {mc.label} ▼
        </button>
      </div>

      {showModeModal && (
        <ModeSwitchModal currentMode={mode} onSelect={setMode} onClose={() => setShowModeModal(false)}/>
      )}

      {/* Mode banner */}
      {mode !== "student" && (
        <div style={{ background: mc.color+"18", borderBottom: `1px solid ${mc.color}33`,
          padding: "5px 14px", fontSize: 11, color: mc.color, fontWeight: 700, textAlign: "center" }}>
          {mode === "teacher"
            ? `📋 先生モード｜${currentStudent.name}さんのデータ｜タスク配信・ポイント付与が可能`
            : `👨‍👩‍👧 保護者ビュー｜${currentStudent.name}さんの学習データのみ表示`}
        </div>
      )}

      {/* Content */}
      <div style={{ padding: "14px 12px", paddingBottom: 82, maxWidth: 480, margin: "0 auto" }}>
        {mode === "parent" ? (
          <ParentView items={items} jukuItems={jukuItems} lessons={lessons} jukuLogs={jukuLogs}
            scores={scores} sessions={sessions} points={points} onAward={awardPoint}/>
        ) : (
          <>
            {tab === "today" && (
              <TodayTab items={items} setItems={setItems} jukuItems={jukuItems}
                lessons={lessons} setLessons={setLessons}
                jukuLogs={jukuLogs} setJukuLogs={setJukuLogs}
                points={points} testPlans={testPlans}/>
            )}
            {tab === "test" && (
              <TestPrepTab testPlans={testPlans} setTestPlans={setTestPlans}
                items={items} setItems={setItems}/>
            )}
            {tab === "schedule" && (
              <ScheduleTab items={items} setItems={setItems} jukuItems={jukuItems}
                setJukuItems={setJukuItems} teacherMode={mode === "teacher"}/>
            )}
            {tab === "timer" && (
              <TimerTab sessions={sessions} setSessions={setSessions}/>
            )}
            {tab === "records" && (
              <RecordsTab lessons={lessons} jukuLogs={jukuLogs} scores={scores} setScores={setScores}/>
            )}
            {tab === "reflect" && (
              <>
                <ReflectionTab reflections={reflections} setReflections={setReflections}
                  items={items} jukuItems={jukuItems} jukuLogs={jukuLogs}
                  sessions={sessions} points={points}/>
                {mode === "teacher" && (
                  <div style={{ marginTop: 16, borderTop: `1px solid ${COLORS.border}`, paddingTop: 16 }}>
                    <SectionLabel color={COLORS.accent}>塾からポイントを贈る</SectionLabel>
                    <PointsPanel points={points} onAward={awardPoint} giverRole="塾"/>
                  </div>
                )}
              </>
            )}
          </>
        )}
      </div>

      {/* Bottom nav */}
      {mode !== "parent" && (
        <div style={{ position: "fixed", bottom: 0, left: 0, right: 0, background: COLORS.card,
          borderTop: `1px solid ${COLORS.border}`, display: "flex", padding: "5px 0 13px", zIndex: 10 }}>
          {TABS.map(t => (
            <button key={t.id} onClick={() => setTab(t.id)} style={{ flex: 1, background: "none",
              border: "none", cursor: "pointer", display: "flex", flexDirection: "column",
              alignItems: "center", gap: 2, padding: "4px 0",
              borderTop: tab === t.id ? `2px solid ${COLORS.accent}` : "2px solid transparent",
              color: tab === t.id ? COLORS.accent : COLORS.gray }}>
              <span style={{ fontSize: 14 }}>{t.icon}</span>
              <span style={{ fontSize: 9, fontWeight: tab === t.id ? 700 : 400 }}>{t.label}</span>
            </button>
          ))}
        </div>
      )}
    </div>
  );
}
