"use client";

export default function BrandMark(){
  return <span className="brand-mark" aria-hidden="true">
    <svg viewBox="0 0 24 24" width="21" height="21" fill="none" xmlns="http://www.w3.org/2000/svg">
      <path d="M4 18.5L10.1 12.4L13.6 15.9L20 7.5" stroke="currentColor" strokeWidth="2.1" strokeLinecap="round" strokeLinejoin="round"/>
      <path d="M4 21H20" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" opacity=".55"/>
      <circle cx="19.9" cy="7.5" r="2.1" fill="currentColor"/>
    </svg>
  </span>;
}
