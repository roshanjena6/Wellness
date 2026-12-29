function e(e){let t=e.replace(/^\uFEFF/,``),n=[],r=[],i=``,a=!1;for(let e=0;e<t.length;e++){let o=t.charAt(e);a?o===`"`?t[e+1]===`"`?(i+=`"`,e++):a=!1:i+=o:o===`"`?a=!0:o===`,`?(r.push(i),i=``):o===`
`||o===`\r`?(o===`\r`&&t[e+1]===`
`&&e++,n.push([...r,i]),r=[],i=``):i+=o}return n.push([...r,i]),n.map(e=>e.map(e=>e.trim())).filter(e=>e.some(Boolean))}var t=e=>`﻿${e.map(e=>e.map(e=>{let t=String(e??``),n=/^[=+\-@\t\r]/.test(t)?`'${t}`:t;return/[",\r\n]/.test(n)?`"${n.replaceAll(`"`,`""`)}"`:n}).join(`,`)).join(`\r
`)}`;export{t as n,e as t};