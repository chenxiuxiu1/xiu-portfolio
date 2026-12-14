const fs=require('node:fs');
const read=file=>fs.readFileSync('src/'+file,'utf8');
const pics=Object.fromEntries(['desk','coast','town','green','orange','gray'].map(name=>[name,'data:image/webp;base64,'+fs.readFileSync('src/'+name+'.webp').toString('base64')]));
const script=read('app.js').replace('/*ASSETS*/{}',JSON.stringify(pics));
const result=read('index.html').replace('<link rel="stylesheet" href="style.css">',()=>'<style>'+read('style.css')+'</style>').replace('<script src="app.js"></script>',()=>'<script>'+script+'</script>');
fs.mkdirSync('dist',{recursive:true});
fs.writeFileSync('dist/index.html',result);

