import {readFileSync,writeFileSync} from 'node:fs'
const html=readFileSync('dist/index.html','utf8')
const tag=/<script type="module" crossorigin src="([^"]+)"><\/script>/
const js=readFileSync('dist'+html.match(tag)[1],'utf8')
writeFileSync('雪落洛师.html',html.replace(tag,()=>'<script type="module">'+js+'</script>'))
