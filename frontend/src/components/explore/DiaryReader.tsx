import { useLayoutEffect, useRef, useState } from 'react';
import { ChevronLeft, ChevronRight, MapPin, X } from 'lucide-react';
import type { AnchorFeature } from '../../types/xiake';

export interface Book {
  title: string;
  lines: string[];
  stops: { id: string; start: number; end: number }[];
}
export interface PageLocation {
  book: Book;
  start?: number;
  end?: number;
}

interface ReaderProps {
  page: PageLocation;
  books: Book[];
  anchors: AnchorFeature[];
  turn: (page: PageLocation) => void;
  onOpen: (stop: AnchorFeature) => void;
  back: () => void;
  onClose: () => void;
}

export function DiaryReader({page, books, anchors, turn, onOpen, back, onClose}: ReaderProps) {
  const {book, start=0, end=0} = page;
  const number = books.indexOf(book);
  const [size, setSize] = useState(18);
  const [columns, setColumns]=useState(false);
  const pane = useRef<HTMLDivElement>(null);
  useLayoutEffect(() => {
    const node = pane.current!;
    const selection = node.querySelector('mark');
    node.scrollTop = 0;
    node.scrollLeft = 0;
    node.focus({preventScroll:true});
    if (selection) selection.scrollIntoView({block:'center',inline:'center'});
  }, [page,columns]);
  let offset = 0;
  return <div className="full-diary" data-columns={columns}>
    <header>
      <button onClick={back}><ChevronLeft size={16}/>篇目</button>
      <h2>{book.title}</h2>
      <button onClick={onClose} aria-label="关闭原典"><X size={20}/></button>
    </header>
    {book.stops.length>0 && <nav aria-label="本篇关联站点">
      {book.stops.map(stop=>{
        const anchor=anchors.find(a=>a.id===stop.id);
        return anchor && <button key={stop.id} onClick={()=>onOpen(anchor)} title="前往行纪与地图">
          <MapPin size={14}/>{anchor.properties.ancientName.split('（')[0]}
        </button>;
      })}
    </nav>}
    <div className="diary-copy scroll-parchment" tabIndex={0} ref={pane}
      onWheel={e=>{
        if(columns && Math.abs(e.deltaY)>Math.abs(e.deltaX)) e.currentTarget.scrollLeft-=e.deltaY;
      }} style={{fontSize:size}}>
      {book.lines.map(line=>{
        const from = offset;
        offset += line.length;
        const left = Math.max(0,start-from), right = Math.min(line.length,end-from);
        const heading = line.length<=15 && !/[，。！？：；]/.test(line);
        return <p key={from} className={heading ? 'diary-date' : undefined}>
          {right>left ? <>{line.slice(0,left)}<mark>{line.slice(left,right)}</mark>{line.slice(right)}</> : line}
        </p>;
      })}
      <a href={'https://zh.wikisource.org/wiki/徐霞客遊記/'+book.title} target="_blank" rel="noreferrer">徐弘祖《{book.title}》 · 维基文库底本 ↗</a>
    </div>
    <footer>
      <button disabled={!number} onClick={()=>turn({book:books[number-1]})}>上一篇</button>
      <span>{number+1} / {books.length}</span>
      <button disabled={number===books.length-1} onClick={()=>turn({book:books[number+1]})}>下一篇</button>
      <button aria-pressed={columns} onClick={()=>setColumns(!columns)}>{columns?'横排':'竖排'}</button>
      <button aria-label="缩小字号" disabled={size<=16} onClick={()=>setSize(size-2)}>字−</button>
      <button aria-label="放大字号" disabled={size>=26} onClick={()=>setSize(size+2)}>字＋</button>
    </footer>
  </div>;
}
