/* eslint-disable react-hooks/set-state-in-effect -- the saved cart is read from localStorage after mount (SSR-safe hydration) */
"use client";
import {createContext,useContext,useEffect,useMemo,useState,ReactNode,useCallback} from "react";
import type {Category,Product} from "@/lib/data";import {maxQty} from "@/lib/stock";
type CartItem={product:Product;qty:number};
type ShopCtx={items:CartItem[];add:(p:Product,qty?:number)=>void;change:(id:number,n:number)=>void;remove:(id:number)=>void;clear:()=>void;count:number;subtotal:number;hydrated:boolean;products:Product[];categories:Category[]};
const C=createContext<ShopCtx|null>(null);
const STORAGE_KEY="pasari-cart-v2";
export function ShopProvider({children,catalog}:{children:ReactNode;catalog:{products:Product[];categories:Category[]}}){
 const products=catalog.products;
 const [items,setItems]=useState<CartItem[]>([]);const [hydrated,setHydrated]=useState(false);
 useEffect(()=>{
  try {
   const raw=window.localStorage.getItem(STORAGE_KEY);
   if(raw){
    const saved=JSON.parse(raw) as unknown;
    if(Array.isArray(saved)){
     const merged=new Map<number,number>();
     for(const row of saved){
      if(!row||typeof row.id!=="number"||typeof row.qty!=="number"||!Number.isFinite(row.qty)||row.qty<=0)continue;
      if(!products.some(p=>p.id===row.id))continue;
      merged.set(row.id,(merged.get(row.id)||0)+Math.floor(row.qty));
     }
     setItems([...merged.entries()].filter(([,qty])=>qty>0).flatMap(([id,qty])=>{const product=products.find(p=>p.id===id);return product&&maxQty(product)>0?[{product,qty:Math.min(maxQty(product),qty)}]:[]}));
    }
   }
  }catch{try{window.localStorage.removeItem(STORAGE_KEY)}catch{/* Storage may be disabled by the browser. */}}
  setHydrated(true);
 },[products]);
 useEffect(()=>{if(hydrated){try{window.localStorage.setItem(STORAGE_KEY,JSON.stringify(items.map(i=>({id:i.product.id,qty:i.qty}))))}catch{/* Cart remains usable for this session if storage is unavailable. */}}},[items,hydrated]);
 const add=useCallback((p:Product,qty=1)=>{const live=products.find(x=>x.id===p.id)??p;const cap=maxQty(live);if(cap<=0)return;const safeQty=Math.max(1,Math.min(cap,Math.floor(Number.isFinite(qty)?qty:1)));setItems(old=>{const x=old.find(i=>i.product.id===p.id);return x?old.map(i=>i.product.id===p.id?{...i,qty:Math.min(cap,i.qty+safeQty)}:i):[...old,{product:live,qty:safeQty}]})},[products]);
 const change=(id:number,n:number)=>{const safe=Math.floor(Number.isFinite(n)?n:0);setItems(old=>safe<=0?old.filter(i=>i.product.id!==id):old.map(i=>i.product.id===id?{...i,qty:Math.min(maxQty(i.product),safe)}:i))};
 const remove=(id:number)=>setItems(old=>old.filter(i=>i.product.id!==id));const clear=()=>setItems([]);
 const value=useMemo(()=>({items,add,change,remove,clear,hydrated,products,categories:catalog.categories,count:items.reduce((a,i)=>a+i.qty,0),subtotal:items.reduce((a,i)=>a+i.qty*i.product.price,0)}),[items,hydrated,products,catalog.categories,add]);
 return <C.Provider value={value}>{children}</C.Provider>
}
export function useShop(){const v=useContext(C);if(!v)throw new Error("useShop must be inside ShopProvider");return v}
