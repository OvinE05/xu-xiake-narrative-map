import { useDeferredValue, useEffect, useMemo, useRef, useState } from 'react';
import { ArrowUpRight, Search, Stamp, X } from 'lucide-react';
import { findStops, searchForm, matchCharacter } from '../../state/atlasState';
import type { AnchorFeature } from '../../types/xiake';
import { useAtlasData } from '../../hooks/useAtlasData';
import { DiaryReader, type Book, type PageLocation } from './DiaryReader';
import { ResponsiveImage } from '../common/ResponsiveImage';
import './finder.css';

export function Finder({ anchors, stamps, onOpen, onClose, citation }: {
  citation?: string;
  anchors: AnchorFeature[];
  stamps: string[];
  onOpen: (anchor: AnchorFeature) => void;
  onClose: () => void;
}) {
  const [query, setQuery] = useState('');
  const [tab, setTab] = useState<'all'|'collected'|'diaries'>(citation ? 'diaries' : 'all');
  const collected = tab==='collected';
  const diaries = tab==='diaries';
  const { data: books, failed, retry } = useAtlasData<Book[]>('/data/diaries.json', diaries);
  const [page, turn] = useState<PageLocation>();
  const input = useRef<HTMLInputElement>(null);
  useEffect(()=>{
    if (!citation || !books) return;
    const book = books.find(b=>b.stops.some(s=>s.id===citation));
    if (book) turn({book,...book.stops.find(stop=>stop.id===citation)});
  }, [citation,books]);
  const index = useMemo(()=>books?.map(book=>{
    const text=book.lines.join('');
    // One input character per output character so a match retains its source offsets.
    const key=text.replace(/[\u3400-\u9fff]/g,matchCharacter);
    return {book,text,key};
  }),[books]);
  const filter = useDeferredValue(query.trim());
  const hits = useMemo(()=> {
    if (!diaries || !index) return [];
    const term = filter.replace(/\s/g,'').replace(/[\u3400-\u9fff]/g,matchCharacter);
    return index.flatMap(({book,text,key})=>{
      const start = term ? key.indexOf(term) : -1;
      if(start<0 && term && !searchForm(book.title).includes(searchForm(term))) return [];
      return [{book,start:Math.max(0,start),end:start<0 ? 0 : start+term.length,
        preview:(start>8?'…':'')+text.slice(Math.max(0,start-8),Math.max(0,start)+44)}];
    });
  },[diaries,index,filter]);
  const dialog = useRef<HTMLDialogElement>(null);
  const list = useRef<HTMLDivElement>(null);
  useEffect(() => {
    const node = dialog.current!;
    node.showModal();
    return () => node.close();
  }, []);
  useEffect(() => { if (list.current) list.current.scrollTop = 0; }, [query, tab]);
  const terms = query.trim().split(/\s+/).map(searchForm).filter(Boolean);
  const results = findStops(anchors,query).filter(a=>!collected || stamps.includes(a.id));
  return <dialog ref={dialog} className="finder" aria-label="搜索游记" onCancel={onClose}
    onClick={event => { if (event.target === event.currentTarget) onClose(); }}>
    {page && books ? <DiaryReader page={page} books={books} anchors={anchors} onOpen={onOpen} onClose={onClose} turn={turn}
      back={()=>{turn(undefined);requestAnimationFrame(()=>input.current?.focus());}}/> : <div>
      <form onSubmit={event => { event.preventDefault(); if(diaries) { if(hits[0]) turn(hits[0]); } else if (results.length) onOpen(results[0]); }}>
        <Search size={22}/>
        <input ref={input} autoFocus type="search" value={query} aria-label="搜索游记" placeholder={diaries ? "搜篇名或原文词句" : "搜地名、年份、篇名或引文"} onChange={e=>setQuery(e.target.value)}/>
        <button type="button" aria-label="关闭搜索" className="folio-close" onClick={onClose}><X size={20}/></button>
      </form>
      <div className="find-tabs">
        <button onClick={()=>setTab('all')} aria-pressed={tab==='all'}>全部行迹</button>
        <button onClick={()=>setTab('collected')} aria-pressed={collected}><Stamp size={15}/>我的印记</button>
        <button onClick={()=>setTab('diaries')} aria-pressed={diaries}>原典全文</button>
        <span role="status">{diaries ? hits.length+' 篇' : results.length+' 站'}</span>
      </div>
      <div ref={list} className="find-list scroll-parchment">
        {diaries ? <>
          {failed ? <button onClick={retry}>载入失败，点击重试</button> : !books ? <p>展卷中…</p> :
            !hits.length ? <p>未找到相关篇目，请试试繁体原字或更短的词句。</p> :
            hits.map((hit,i)=><button key={hit.book.title} onClick={()=>turn(hit)}>
              <em>{String(i+1).padStart(2,'0')}</em>
              <span className="find-text"><b>{hit.book.title}</b><small>{hit.preview}</small></span>
              <ArrowUpRight size={16}/>
            </button>)}
        </> : <>
        {!results.length && <p>{collected && !stamps.length ? '在行纪中盖印，便能在这里重访。' : '未找到相关行迹，试试“黄山”或“云散日朗”。'}</p>}
        {results.map(anchor => {
          const p = anchor.properties;
          const image = p.modernComparison.gallery?.[0]?.url ?? p.modernComparison.imageUrl;
          const content = [p.originalQuote,p.xiakeObservation].find(s=>terms.some(t=>searchForm(s).includes(t)));
          const excerpt = !content || terms.some(t=>searchForm(p.ancientName).includes(t)) ? p.essayTitle + '　' + p.modernName :
            content;
          const match = terms.length ? searchForm(excerpt).indexOf(terms[0]) : -1;
          return <button key={anchor.id} onClick={()=>onOpen(anchor)}>
            {image && <ResponsiveImage variant="thumb" src={image} alt="" className="find-thumb"/>}
            <span><b>{p.ancientName}</b>
              <small>{match>12 ? '…'+excerpt.slice(match-5) : excerpt}</small></span>
            <em>{p.year}</em><ArrowUpRight size={16}/>
          </button>;
        })}</>}
      </div>
    </div>}
  </dialog>;
}
