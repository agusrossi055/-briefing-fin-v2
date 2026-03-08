"use client";
import { useState, useEffect, useCallback, useRef } from "react";

const C = {
  bg:"#0b0d0f",surface:"#131618",surfaceAlt:"#181b1e",border:"#222527",borderLight:"#1c1f21",
  text:"#e4e4e6",textMuted:"#8a8c8f",textFaint:"#505356",accent:"#c8a24e",
  accentDim:"rgba(200,162,78,0.1)",accentBorder:"rgba(200,162,78,0.18)",
  green:"#34d399",greenBg:"rgba(52,211,153,0.07)",greenBorder:"rgba(52,211,153,0.15)",
  red:"#f87171",redBg:"rgba(248,113,113,0.07)",redBorder:"rgba(248,113,113,0.15)",
  dim:"rgba(255,255,255,0.03)"
};

async function apiBatch(symbols){try{const r=await fetch(`/api/batch-quotes?symbols=${symbols.join(",")}`);const d=await r.json();return d.quotes||{};}catch{return {};}}
async function apiQuote(sym){try{const r=await fetch(`/api/quote?symbol=${encodeURIComponent(sym)}`);return await r.json();}catch{return null;}}
async function apiSearch(q){try{const r=await fetch(`/api/search?q=${encodeURIComponent(q)}`);const d=await r.json();return d.results||[];}catch{return [];}}

async function claude(prompt, sys) {
  try {
    const r = await fetch("/api/claude", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ prompt, system: sys }),
    });
    const d = await r.json();
    if (d.error) return "Error: " + d.error;
    return d.text || "Sin datos.";
  } catch (e) {
    return "Error de conexión.";
  }
}

function RichText({text}){
  if(!text)return null;
  return(<div style={{lineHeight:1.7}}>{text.split("\n").filter(Boolean).map((l,i)=>{
    let h=l.replace(/\*\*(.+?)\*\*/g,`<strong style="color:${C.text}">$1</strong>`).replace(/\*(.+?)\*/g,"<em>$1</em>");
    if(l.match(/^[-•]\s/))h=`<span style="display:block;padding-left:1em;text-indent:-0.7em">${h}</span>`;
    return <span key={i} style={{display:"block",marginBottom:3}} dangerouslySetInnerHTML={{__html:h}}/>;
  })}</div>);
}

function Spin({size=14}){return <span style={{display:"inline-block",width:size,height:size,border:`2px solid ${C.border}`,borderTopColor:C.accent,borderRadius:"50%",animation:"spin .7s linear infinite"}}/>;}

function Card({title,icon,children,headerRight,style}){
  return(<div style={{background:C.surface,borderRadius:12,border:`1px solid ${C.border}`,...style}}>
    <div style={{display:"flex",alignItems:"center",justifyContent:"space-between",padding:"13px 16px 10px",borderBottom:`1px solid ${C.borderLight}`}}>
      <div style={{display:"flex",alignItems:"center",gap:7}}>{icon&&<span style={{fontSize:13}}>{icon}</span>}
        <h2 style={{margin:0,fontSize:10.5,fontWeight:650,letterSpacing:"0.08em",textTransform:"uppercase",color:C.textFaint}}>{title}</h2></div>
      {headerRight}</div>
    <div style={{padding:"12px 16px 16px"}}>{children}</div></div>);
}

function Btn({children,onClick,active,small,style}){
  const[h,setH]=useState(false);
  return(<button onClick={onClick} onMouseEnter={()=>setH(true)} onMouseLeave={()=>setH(false)}
    style={{background:active?C.accent:h?C.surfaceAlt:"transparent",color:active?C.bg:C.textMuted,
      border:`1px solid ${active?C.accent:C.border}`,borderRadius:6,padding:small?"3px 9px":"5px 13px",
      fontSize:small?10:11,fontWeight:600,cursor:"pointer",transition:"all .15s",...style}}>{children}</button>);
}

function TickerSearch({onAdd}){
  const[q,setQ]=useState("");const[loading,setLoading]=useState(false);const[results,setResults]=useState([]);
  const[selected,setSelected]=useState(null);const[quote,setQuote]=useState(null);
  const[analysis,setAnalysis]=useState(null);const[analyzing,setAnalyzing]=useState(false);

  const search=async()=>{
    if(!q.trim())return;setLoading(true);setSelected(null);setQuote(null);setAnalysis(null);
    const r=await apiSearch(q.trim());setResults(r);
    if(r.length>0){selectR(r[0]);}
    setLoading(false);
  };
  const selectR=async(r)=>{
    setSelected(r);setQuote(null);setAnalysis(null);
    const fq=await apiQuote(r.symbol);
    if(fq&&!fq.error)setQuote(fq);
  };
  const analyze=async()=>{
    if(!selected)return;setAnalyzing(true);
    const r=await claude(
      `Análisis de inversión breve de ${selected.symbol} (${selected.name}): perspectiva, riesgos, catalizadores, consenso analistas. Máx 120 palabras. Español.`,
      "Analista financiero senior. Conciso. Español."
    );
    setAnalysis(r);setAnalyzing(false);
  };
  const isPos=quote&&quote.changePct>0;
  const isNeg=quote&&quote.changePct<0;

  return(
    <Card title="Buscar Ticker" icon="🔍">
      <div style={{display:"flex",gap:8}}>
        <input value={q} onChange={e=>setQ(e.target.value)} onKeyDown={e=>e.key==="Enter"&&search()}
          placeholder="Ticker o nombre (TSLA, Microsoft...)"
          style={{flex:1,background:C.dim,border:`1px solid ${C.border}`,borderRadius:7,padding:"9px 13px",
            color:C.text,fontSize:13,fontFamily:"'DM Mono',monospace",outline:"none"}}/>
        <Btn onClick={search} style={{padding:"9px 18px"}}>{loading?<Spin size={11}/>:"Buscar"}</Btn>
      </div>
      {results.length>1&&(
        <div style={{marginTop:8,display:"flex",flexWrap:"wrap",gap:4}}>
          {results.map((r,i)=>(
            <button key={i} onClick={()=>selectR(r)}
              style={{background:selected?.symbol===r.symbol?C.accentDim:C.dim,
                border:`1px solid ${selected?.symbol===r.symbol?C.accentBorder:C.borderLight}`,
                borderRadius:5,padding:"3px 9px",cursor:"pointer",fontSize:10.5,
                color:selected?.symbol===r.symbol?C.accent:C.textMuted,
                fontFamily:"'DM Mono',monospace",fontWeight:selected?.symbol===r.symbol?700:400}}>
              {r.symbol}
            </button>
          ))}
        </div>
      )}
      {selected&&(
        <div style={{marginTop:12,padding:"13px 15px",background:C.dim,borderRadius:10,border:`1px solid ${C.borderLight}`}}>
          <div style={{display:"flex",justifyContent:"space-between",alignItems:"center"}}>
            <div>
              <span style={{fontWeight:700,fontSize:15,color:C.accent,fontFamily:"'DM Mono',monospace"}}>{selected.symbol}</span>
              <span style={{fontSize:12,color:C.textMuted,marginLeft:8}}>{selected.name}</span>
            </div>
            {quote?(
              <div style={{display:"flex",alignItems:"baseline",gap:10}}>
                <span style={{fontWeight:600,fontSize:15,fontFamily:"'DM Mono',monospace",color:C.text}}>${quote.price?.toFixed(2)}</span>
                {quote.changePct!==0&&(
                  <span style={{fontSize:11,fontWeight:600,fontFamily:"'DM Mono',monospace",
                    color:isPos?C.green:isNeg?C.red:C.textMuted,
                    background:isPos?C.greenBg:isNeg?C.redBg:C.dim,
                    padding:"2px 7px",borderRadius:5}}>
                    {isPos?"+":""}{quote.changePct?.toFixed(2)}%
                  </span>
                )}
              </div>
            ):<Spin size={12}/>}
          </div>
          {quote&&(
            <div style={{display:"flex",gap:14,marginTop:8,fontSize:10.5,color:C.textFaint,fontFamily:"'DM Mono',monospace"}}>
              <span>O: <span style={{color:C.textMuted}}>{quote.open?.toFixed(2)}</span></span>
              <span>H: <span style={{color:C.textMuted}}>{quote.high?.toFixed(2)}</span></span>
              <span>L: <span style={{color:C.textMuted}}>{quote.low?.toFixed(2)}</span></span>
              <span>PC: <span style={{color:C.textMuted}}>{quote.prevClose?.toFixed(2)}</span></span>
            </div>
          )}
          <div style={{display:"flex",gap:8,marginTop:10}}>
            <Btn small onClick={analyze}>{analyzing?"...":"Análisis IA"}</Btn>
            <Btn small onClick={()=>{
              onAdd({ticker:selected.symbol,name:selected.name});
              setQ("");setSelected(null);setQuote(null);setResults([]);setAnalysis(null);
            }}>+ Watchlist</Btn>
          </div>
          {(analyzing||analysis)&&(
            <div style={{marginTop:10,padding:"10px 13px",background:C.bg,borderRadius:7,fontSize:12,
              color:C.textMuted,borderLeft:`2px solid ${C.accent}`}}>
              {analyzing?<div style={{display:"flex",alignItems:"center",gap:6}}><Spin size={11}/> Analizando...</div>:<RichText text={analysis}/>}
            </div>
          )}
        </div>
      )}
    </Card>
  );
}

function WatchlistRow({item,priceData,onRemove}){
  const[analysis,setAnalysis]=useState(null);const[analyzing,setAnalyzing]=useState(false);const[show,setShow]=useState(false);
  const handleIA=async()=>{
    if(analysis){setShow(!show);return;}setAnalyzing(true);setShow(true);
    const r=await claude(`Análisis breve de ${item.ticker} (${item.name}): perspectiva, riesgos, catalizadores, consenso. Máx 120 palabras. Español.`,"Analista financiero. Conciso. Español.");
    setAnalysis(r);setAnalyzing(false);
  };
  const d=priceData;const hasErr=d&&d.error;
  const isPos=d&&!hasErr&&d.changePct>0;const isNeg=d&&!hasErr&&d.changePct<0;
  return(<div>
    <div style={{display:"flex",alignItems:"center",justifyContent:"space-between",padding:"10px 0",borderBottom:`1px solid ${C.borderLight}`}}>
      <div style={{flex:1,minWidth:0}}>
        <span style={{fontWeight:700,fontSize:13,color:C.accent,fontFamily:"'DM Mono',monospace"}}>{item.ticker}</span>
        <span style={{fontSize:10.5,color:C.textFaint,marginLeft:7}}>{item.name}</span>
      </div>
      <div style={{display:"flex",alignItems:"center",gap:8}}>
        {!d?<Spin size={11}/>:hasErr?<span style={{fontSize:10,color:C.red}}>N/A</span>:(
          <>
            <span style={{fontWeight:600,fontSize:13,fontFamily:"'DM Mono',monospace",color:C.text}}>${d.price?.toFixed(2)}</span>
            {d.changePct!==0&&(<span style={{fontSize:10,fontWeight:600,fontFamily:"'DM Mono',monospace",
              color:isPos?C.green:isNeg?C.red:C.textMuted,background:isPos?C.greenBg:isNeg?C.redBg:C.dim,
              padding:"1px 6px",borderRadius:4}}>{isPos?"+":""}{d.changePct?.toFixed(2)}%</span>)}
          </>
        )}
        <Btn small onClick={handleIA} active={show} style={{fontSize:9,padding:"2px 7px"}}>IA</Btn>
        <button onClick={()=>onRemove(item.ticker)} style={{background:"transparent",border:"none",color:C.textFaint,cursor:"pointer",fontSize:13,padding:"1px 3px"}}
          onMouseEnter={e=>e.target.style.color=C.red} onMouseLeave={e=>e.target.style.color=C.textFaint}>×</button>
      </div>
    </div>
    {show&&(<div style={{padding:"9px 12px",margin:"3px 0 5px",background:C.dim,borderRadius:7,fontSize:11.5,color:C.textMuted,borderLeft:`2px solid ${C.accent}`}}>
      {analyzing?<div style={{display:"flex",alignItems:"center",gap:6}}><Spin size={11}/> Analizando...</div>:<RichText text={analysis}/>}
    </div>)}
  </div>);
}

function Watchlist({items,onRemove,onAdd}){
  const[prices,setPrices]=useState({});const[refreshing,setRefreshing]=useState(false);
  const[countdown,setCountdown]=useState(300);const[showAdd,setShowAdd]=useState(false);
  const[addT,setAddT]=useState("");const[addN,setAddN]=useState("");
  const[lastRefresh,setLastRefresh]=useState(null);const timerRef=useRef(null);const cdRef=useRef(null);

  const refresh=useCallback(async(list)=>{
    if(list.length===0)return;setRefreshing(true);
    const r=await apiBatch(list.map(t=>t.ticker));
    setPrices(r);setRefreshing(false);setCountdown(300);setLastRefresh(new Date());
  },[]);

  useEffect(()=>{refresh(items);},[items.length]);
  useEffect(()=>{
    clearInterval(timerRef.current);clearInterval(cdRef.current);
    timerRef.current=setInterval(()=>refresh(items),300000);
    cdRef.current=setInterval(()=>setCountdown(p=>p<=1?300:p-1),1000);
    return()=>{clearInterval(timerRef.current);clearInterval(cdRef.current);};
  },[items,refresh]);

  const quickAdd=()=>{
    if(!addT.trim())return;
    onAdd({ticker:addT.trim().toUpperCase(),name:addN.trim()||addT.trim().toUpperCase()});
    setAddT("");setAddN("");setShowAdd(false);
  };
  const m=Math.floor(countdown/60),s=countdown%60;

  return(
    <Card title="Watchlist" icon="◉" headerRight={
      <div style={{display:"flex",alignItems:"center",gap:6}}>
        <span style={{fontSize:9,color:C.textFaint,fontFamily:"'DM Mono',monospace"}}>
          {refreshing?<Spin size={9}/>:`${m}:${s.toString().padStart(2,"0")}`}
        </span>
        <span style={{fontSize:8.5,padding:"1px 6px",borderRadius:10,fontWeight:600,
          background:C.greenBg,color:C.green,border:`1px solid ${C.greenBorder}`}}>Finnhub</span>
        <Btn small onClick={()=>refresh(items)} style={{fontSize:9,padding:"2px 8px"}}>↻</Btn>
        <Btn small onClick={()=>setShowAdd(!showAdd)} active={showAdd} style={{fontSize:9,padding:"2px 8px"}}>+</Btn>
      </div>}>
      {lastRefresh&&(<div style={{fontSize:9,color:C.textFaint,marginBottom:6}}>
        Actualizado: {lastRefresh.toLocaleTimeString("es-AR",{hour:"2-digit",minute:"2-digit",second:"2-digit"})}
      </div>)}
      {showAdd&&(
        <div style={{display:"flex",gap:5,marginBottom:10,padding:"8px 10px",background:C.dim,borderRadius:7,border:`1px solid ${C.borderLight}`}}>
          <input value={addT} onChange={e=>setAddT(e.target.value)} onKeyDown={e=>e.key==="Enter"&&quickAdd()}
            placeholder="Ticker" style={{width:65,background:"transparent",border:`1px solid ${C.border}`,borderRadius:5,
              padding:"5px 7px",color:C.accent,fontSize:11,fontFamily:"'DM Mono',monospace",outline:"none",textTransform:"uppercase"}}/>
          <input value={addN} onChange={e=>setAddN(e.target.value)} onKeyDown={e=>e.key==="Enter"&&quickAdd()}
            placeholder="Nombre (opc.)" style={{flex:1,background:"transparent",border:`1px solid ${C.border}`,borderRadius:5,
              padding:"5px 7px",color:C.text,fontSize:11,outline:"none"}}/>
          <Btn small onClick={quickAdd}>OK</Btn>
        </div>
      )}
      {items.map(item=><WatchlistRow key={item.ticker} item={item} priceData={prices[item.ticker]} onRemove={onRemove}/>)}
      {items.length===0&&<div style={{textAlign:"center",padding:"20px 0",color:C.textFaint,fontSize:12}}>Watchlist vacía.</div>}
    </Card>
  );
}

function NewsFeed(){
  const SECTS=[
    {id:"energy",icon:"⛽",label:"Energía",q:"oil gas energy market"},
    {id:"tech",icon:"💻",label:"Tech",q:"technology AI semiconductor stocks"},
    {id:"finance",icon:"🏦",label:"Finanzas",q:"banking financial sector"},
    {id:"latam",icon:"🌎",label:"LatAm",q:"Argentina Latin America economy"}
  ];
  const[news,setNews]=useState({});const[loading,setLoading]=useState({});const[last,setLast]=useState(null);

  const fetchS=useCallback(async(s)=>{
    setLoading(p=>({...p,[s.id]:true}));
    const r=await claude(
      `Las 4 noticias financieras más recientes sobre: ${s.q}. JSON: [{"headline":"...","summary":"...","source":"..."}]. SOLO JSON. Español.`,
      "Agregador de noticias. SOLO JSON. Español."
    );
    try{
      const m=r.replace(/```json|```/g,"").trim().match(/\[[\s\S]*\]/);
      setNews(p=>({...p,[s.id]:m?JSON.parse(m[0]):[{headline:"Sin noticias",summary:"",source:"—"}]}));
    }catch{setNews(p=>({...p,[s.id]:[{headline:"Error",summary:"Refrescá.",source:"—"}]}));}
    setLoading(p=>({...p,[s.id]:false}));
  },[]);

  const refreshAll=useCallback(()=>{SECTS.forEach(s=>fetchS(s));setLast(new Date());},[fetchS]);
  useEffect(()=>{refreshAll();},[]);

  return(
    <Card title="Noticias del Mercado" icon="◎" headerRight={
      <div style={{display:"flex",alignItems:"center",gap:8}}>
        {last&&<span style={{fontSize:9.5,color:C.textFaint}}>{last.toLocaleTimeString("es-AR",{hour:"2-digit",minute:"2-digit"})}</span>}
        <Btn small onClick={refreshAll}>↻ Refrescar</Btn>
      </div>}>
      <div style={{display:"flex",flexWrap:"wrap",gap:4,marginBottom:13}}>
        {SECTS.map(s=>(<span key={s.id} style={{fontSize:9.5,padding:"2px 9px",borderRadius:14,
          background:C.accentDim,color:C.accent,fontWeight:600,border:`1px solid ${C.accentBorder}`}}>{s.icon} {s.label}</span>))}
      </div>
      {SECTS.map(s=>(<div key={s.id} style={{marginBottom:16}}>
        <div style={{fontSize:9.5,fontWeight:700,color:C.textFaint,textTransform:"uppercase",
          letterSpacing:"0.06em",marginBottom:7,paddingBottom:5,borderBottom:`1px solid ${C.borderLight}`}}>{s.icon} {s.label}</div>
        {loading[s.id]?(<div style={{display:"flex",alignItems:"center",gap:7,padding:"12px 0",color:C.textFaint,fontSize:11}}><Spin size={11}/> Buscando...</div>
        ):(news[s.id]||[]).map((n,i)=>(<div key={i} style={{padding:"8px 0",borderBottom:i<(news[s.id]?.length||0)-1?`1px solid ${C.borderLight}`:"none"}}>
          <div style={{fontWeight:600,fontSize:12.5,color:C.text,lineHeight:1.45,marginBottom:2}}>{n.headline}</div>
          <div style={{fontSize:11.5,color:C.textMuted,lineHeight:1.55,marginBottom:2}}>{n.summary}</div>
          <span style={{fontSize:9.5,color:C.textFaint,fontWeight:500}}>{n.source}</span>
        </div>))}
      </div>))}
    </Card>
  );
}

function MarketPulse(){
  const[pulse,setPulse]=useState(null);const[loading,setLoading]=useState(false);
  const go=async()=>{setLoading(true);
    const r=await claude("Resumen diario del mercado (máx 120 palabras): sentimiento, movimientos clave, eventos macro. Datos concretos. Español.","Estratega de mercado. Conciso. Español.");
    setPulse(r);setLoading(false);};
  useEffect(()=>{go();},[]);
  return(<Card title="Market Pulse" icon="◈" headerRight={<Btn small onClick={go} style={{fontSize:9,padding:"2px 8px"}}>↻</Btn>}>
    {loading?(<div style={{display:"flex",alignItems:"center",gap:7,color:C.textFaint,fontSize:11,padding:"5px 0"}}><Spin size={11}/> Generando...</div>
    ):(<div style={{fontSize:12.5,color:C.textMuted,lineHeight:1.7}}><RichText text={pulse}/></div>)}
  </Card>);
}

const DEFAULT_WL=[
  {ticker:"VIST",name:"Vista Energy"},{ticker:"YPF",name:"YPF S.A."},{ticker:"AAPL",name:"Apple Inc."},
  {ticker:"GOOGL",name:"Alphabet Inc."},{ticker:"MSFT",name:"Microsoft Corp."},{ticker:"SPY",name:"S&P 500 ETF"},
  {ticker:"QQQ",name:"Nasdaq 100 ETF"},{ticker:"GGAL",name:"Grupo Galicia"}
];

export default function Home(){
  const[wl,setWl]=useState(DEFAULT_WL);
  const date=new Date().toLocaleDateString("es-AR",{weekday:"long",year:"numeric",month:"long",day:"numeric"});
  return(<>
    <style>{`
      @keyframes spin{to{transform:rotate(360deg)}}
      @keyframes fadeUp{from{opacity:0;transform:translateY(8px)}to{opacity:1;transform:translateY(0)}}
      ::placeholder{color:${C.textFaint}}
      ::-webkit-scrollbar{width:3px}
      ::-webkit-scrollbar-thumb{background:${C.border};border-radius:3px}
      *{box-sizing:border-box}
    `}</style>
    <div style={{fontFamily:"'Outfit',-apple-system,sans-serif",background:C.bg,minHeight:"100vh",color:C.text}}>
      <div style={{background:C.surface,borderBottom:`1px solid ${C.border}`,padding:"14px 20px",position:"sticky",top:0,zIndex:100}}>
        <div style={{maxWidth:1120,margin:"0 auto",display:"flex",justifyContent:"space-between",alignItems:"center"}}>
          <div>
            <h1 style={{margin:0,fontSize:19,fontWeight:700,letterSpacing:"-0.02em"}}>
              <span style={{color:C.accent}}>Briefing</span>
              <span style={{color:C.textFaint,fontWeight:300}}>.</span>
              <span style={{fontWeight:300,color:C.textFaint}}>fin</span>
            </h1>
            <p style={{margin:"1px 0 0",fontSize:10.5,color:C.textFaint}}>{date}</p>
          </div>
          <div style={{display:"flex",alignItems:"center",gap:8}}>
            <span style={{fontSize:9,padding:"3px 9px",borderRadius:12,background:C.greenBg,
              color:C.green,fontWeight:600,border:`1px solid ${C.greenBorder}`}}>Finnhub ✓</span>
            <div style={{display:"flex",alignItems:"center",gap:5,fontSize:9.5,color:C.green,
              background:C.greenBg,padding:"3px 10px",borderRadius:14,fontWeight:600,border:`1px solid ${C.greenBorder}`}}>
              <span style={{width:4,height:4,background:C.green,borderRadius:"50%",boxShadow:`0 0 5px ${C.green}`}}/>Live
            </div>
          </div>
        </div>
      </div>
      <div style={{maxWidth:1120,margin:"0 auto",padding:"18px 20px 50px",display:"grid",
        gridTemplateColumns:"1fr 360px",gap:16,animation:"fadeUp .4s ease"}}>
        <div style={{display:"flex",flexDirection:"column",gap:16}}>
          <MarketPulse/>
          <TickerSearch onAdd={item=>{if(!wl.find(w=>w.ticker===item.ticker))setWl(p=>[...p,item]);}}/>
          <NewsFeed/>
        </div>
        <div style={{position:"sticky",top:72,alignSelf:"start"}}>
          <Watchlist items={wl} onRemove={t=>setWl(p=>p.filter(w=>w.ticker!==t))}
            onAdd={item=>{if(!wl.find(w=>w.ticker===item.ticker))setWl(p=>[...p,item]);}}/>
        </div>
      </div>
      <div style={{textAlign:"center",padding:"16px",fontSize:9.5,color:C.textFaint,
        borderTop:`1px solid ${C.borderLight}`,background:C.surface}}>
        Briefing.fin · Precios real-time vía Finnhub · Noticias y análisis vía Claude AI · No constituye asesoramiento financiero
      </div>
    </div>
  </>);
}
