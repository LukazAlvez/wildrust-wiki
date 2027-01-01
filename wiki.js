// Monta as páginas da wiki a partir de dados.js (gerado pelo jogo) e textos.js (escrito à mão).
{
	const W = window.WIKI, T = window.TEXTOS, V = W.valores;
	const main = document.getElementById("conteudo"), menu = document.getElementById("menu");
	const campo = document.getElementById("busca"), achados = document.getElementById("achados"), botaoMenu = document.getElementById("abrir-menu");

	const item = new Map(W.itens.map(i => [i.id, i]));
	const bicho = new Map(W.criaturas.map(c => [c.id, c]));
	const projeto = new Map(W.projetos.map(p => [p.id, p]));
	const LOCAL = { "": "Na mão", bench: "Bancada", fire: "Fogueira", pot: "Panela no fogo", furnace: "Fornalha", anvil: "Bigorna" };
	const GRUPOS = [
		["ferramentas", "Ferramentas"], ["armas-perto", "Armas corpo a corpo"], ["armas-longe", "Armas de longe"], ["municao", "Munição e baterias"],
		["armaduras", "Armaduras"], ["modulos", "Módulos"], ["roupas", "Roupas e mochilas"], ["comida", "Comida e água"], ["remedios", "Remédios"],
		["materiais", "Materiais"], ["fundicao", "Moldes e peças fundidas"], ["projetos", "Projetos"], ["chips", "Chips"], ["implantes", "Implantes"], ["historia", "Cartões de acesso"],
	];

	// --- Peças de texto ---------------------------------------------------------
	const e = v => String(v).replace(/[&<>"']/g, c => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" })[c]);
	const n = v => typeof v === "number" ? String(v).replace(".", ",") : e(v);
	const url = id => id.replace(/_/g, "-").toLowerCase();
	const pct = c => c >= 1 ? "sempre" : n(Math.round(c * 1000) / 10) + "%";
	const faixa = (a, b) => a === b ? String(a) : a + " a " + b;
	const nomeItem = id => item.has(id) ? item.get(id).nome : id;
	const icone = (id, t = 28) => `<img src="icones/${e(id)}.webp" alt="" width="${t}" height="${t}" loading="lazy">`;
	const lkItem = (id, q = "") => `<a class="mat" href="#item-${url(id)}">${icone(id)}<span>${q === "" ? "" : `<span class="num">${e(q)}</span> `}${e(nomeItem(id))}</span></a>`;
	const lkBicho = id => bicho.has(id) ? `<a href="#criatura-${url(id)}">${e(bicho.get(id).nome)}</a>` : e(id);
	const mats = lista => `<div class="mats">${lista.map(([id, q]) => lkItem(id, q > 1 ? q : "")).join("")}</div>`;
	const custo = lista => `<div class="mats">${lista.map(([id, q]) => lkItem(id, q)).join("")}</div>`;
	const foto = (id, alt, legenda = "") => `<figure><img src="fotos/${e(id)}.webp" alt="${e(alt)}" width="1280" height="720" loading="lazy">${legenda ? `<figcaption>${e(legenda)}</figcaption>` : ""}</figure>`;
	// Texto escrito à mão: troca {valor} e [[tipo:id]]
	const rico = t => e(String(t).replace(/\{(\w+)\}/g, (m, k) => k in V ? n(V[k]) : m)).replace(/\[\[(\w+):([\w-]+)(?:\|([^\]]+))?\]\]/g, (m, tipo, id, nome) =>
		tipo === "item" ? `<a href="#item-${url(id)}">${e(nome || nomeItem(id))}</a>` : tipo === "criatura" ? lkBicho(id) : `<a href="#${url(id)}">${nome || id}</a>`);

	// Colunas: [título, função da linha, é número?]. No celular cada linha vira um bloco.
	const tabela = (colunas, linhas) => `<div class="tabela empilha"><table><thead><tr>${colunas.map(c => `<th${c[2] ? ' class="n"' : ""} scope="col">${e(c[0])}</th>`).join("")}</tr></thead><tbody>${
		linhas.map(l => `<tr>${colunas.map(c => { const v = c[1](l); const vazia = v === "" || v == null; return `<td class="${c[2] ? "n" : ""}${vazia ? " vazia" : ""}" data-t="${e(c[0])}">${vazia ? "" : `<div>${v}</div>`}</td>`; }).join("")}</tr>`).join("")}</tbody></table></div>`;

	const cartao = i => `<li><a class="peca" href="#item-${url(i.id)}"><span class="foto">${`<img src="icones/${e(i.id)}.webp" alt="" loading="lazy">`}</span><span>${e(i.nome)}</span>${i.tier ? `<small>Tier ${i.tier}</small>` : ""}</a></li>`;
	const cartaoBicho = c => `<li><a class="peca" href="#criatura-${url(c.id)}"><span class="foto"><img src="criaturas/${e(c.id)}.webp" alt="" loading="lazy"></span><span>${e(c.nome)}</span><small>${n(c.vida)} de vida</small></a></li>`;

	// --- De onde vem e para que serve cada item -----------------------------------
	function origens(id) {
		const achar = [];
		for (const f of T.fontes[id] || []) achar.push([rico(f), "", ""]);
		for (const s of W.saques) for (const l of s.itens) if (l[0] === id) achar.push([`<a href="#saque">${e(s.nome)}</a>`, faixa(l[1], l[2]), pct(l[3])]);
		for (const c of W.criaturas) {
			for (const l of c.loot) if (l[0] === id) achar.push([lkBicho(c.id), faixa(l[1], l[2]), pct(l[3])]);
			if (c.cartao === id) achar.push([lkBicho(c.id), "1", "sempre"]);
		}
		for (const m of W.missoes) for (const p of m.premio) if (p[0] === id) achar.push([`Missão <a href="#missoes">${e(m.nome)}</a>`, String(p[1]), "sempre"]);
		for (const v of W.vende) if (v.item === id) achar.push([`<a href="#loja">Loja do Bento</a>, por ${v.preco} sucatas${v.postos ? `, com ${v.postos} postos livres` : ""}`, String(v.n), ""]);
		if (item.get(id).grupo === "chips") achar.push(["Qualquer boss: um chip sorteado para cada jogador", "1", ""], ["Inimigos elite", "1", "50%"], ["Inimigos veteranos", "1", "12%"]);
		if (item.get(id).grupo === "implantes") achar.push([rico("Qualquer boss: {implante}% de chance de deixar um dos implantes para cada jogador"), "1", ""]);
		return achar;
	}
	const tabReceitas = lista => tabela([
		["Resultado", r => lkItem(r.sai, r.n > 1 ? r.n : "") + (r.nome ? `<div class="fraco">${e(r.nome)}</div>` : "")],
		["Material", r => custo(r.custo) + (r.molde ? `<div class="fraco">${r.molde.startsWith("mold_") ? "Usa o molde, que gasta e não some" : "Precisa ter na mochila, e não some"}: <a href="#item-${url(r.molde)}">${e(nomeItem(r.molde))}</a></div>` : "")],
		["Onde", r => e(LOCAL[r.onde])],
		["Tempo", r => n(r.tempo) + " s", 1],
		["Projeto", r => r.projeto ? `<a href="#item-bp-${url(r.projeto)}">${e(projeto.get(r.projeto).nome)}</a>` : ""],
	], lista);

	// Teclas desenhadas, como no jogo
	const teclas = t => e(t).replace(/(^|[^\p{L}\d])(F\d|Tab|Shift|Espaço|Esc|[A-Z]|\d)(?![\p{L}\d])/gu, "$1<kbd>$2</kbd>");

	// --- Páginas ------------------------------------------------------------------
	const blocos = lista => lista.map(b => {
		switch (b[0]) {
			case "h": return `<h2>${e(b[1])}</h2>`;
			case "foto": return foto(b[1], b[2], b[3]);
			case "p": return `<p>${rico(b[1])}</p>`;
			case "lista": return `<ul>${b[1].map(x => `<li>${rico(x)}</li>`).join("")}</ul>`;
			case "tabela": return tabela(b[1].map((c, k) => [c, l => c === "Tecla" ? teclas(l[k]) : rico(l[k])]), b[2]);
			case "segredo": return `<details><summary>${e(b[1])} (revela a história)</summary><p>${rico(b[2])}</p></details>`;
			case "zonas": return tabela([["Lugar radioativo", z => e(z.nome)], ["Raio", z => n(z.raio) + " m", 1], ["Por segundo, no centro", z => n(z.forca), 1]], W.zonas);
			case "terminal": return `<div class="terminal">${W.terminal.map(([c, d]) => `<div><b>${e(c)}</b><span>${e(d)}</span></div>`).join("")}</div>`;
		}
		return "";
	}).join("");
	const escrita = id => { const p = T.paginas[id]; return `<h1>${e(p.titulo)}</h1>${p.foto ? foto(p.foto, p.legenda, p.legenda) : ""}${blocos(p.blocos)}`; };

	const MENU = [
		["Começar", [["inicio", "Início"], ["historia", "História"], ["sobrevivencia", "Sobrevivência"], ["mata", "A mata"], ["horta", "Horta e cozinha"], ["roupas", "Roupas e mochilas"], ["controles", "Controles"], ["coop", "Jogar em grupo"]]],
		["Equipamento", [["itens", "Itens"], ["armas", "Armas"], ["armaduras", "Armaduras"], ["receitas", "Receitas"], ["construcao", "Construção"]]],
		["Mundo", [["regioes", "Regiões e lugares"], ["criaturas", "Criaturas"], ["saque", "Onde achar"], ["abrigos", "Abrigos"], ["cavalo", "Cavalo"], ["pickup", "Pickup elétrica"], ["carro", "Carro velho"], ["bote", "Bote a gasolina"]]],
		["Vila", [["missoes", "Missões"], ["moradores", "Moradores"], ["loja", "Loja do Bento"]]],
		["Personagem", [["circuitos", "Níveis e circuitos"], ["raridades", "Raridades e chips"]]],
		["O projeto", [["novidades", "Novidades"], ["apoiar", "Apoiar o projeto"], ["futuro", "Ainda não está no jogo"]]],
	];
	const SOBRE = {
		historia: "A guerra, o abrigo e a noite da porta", sobrevivencia: "Fome, sede, fôlego, frio, radiação, peso e luz", mata: "Trechos da floresta, bichos e cogumelos", horta: "Plantar, regar, cercar e cozinhar na panela", roupas: "Sobretudos, poncho e roupa tática com bônus", itens: `${V.itens} itens, com onde achar e para que servem`, armas: "Dano, alcance, recarga e tiers",
		armaduras: "Defesa, encaixes e módulos", receitas: `${V.receitas} receitas e todos os consertos`, construcao: "Peças da base e o que cada uma faz", regioes: "O mapa, os quatro biomas e os lugares", criaturas: `${V.criaturas} criaturas, com golpes e saque`,
		saque: "O que sai de cada carro, cabana e baú", abrigos: "Andares, senhas e bosses", cavalo: "Confiança, doma, cela e galope", pickup: "Velocidade, carga e caçamba", carro: "Peças, montagem e gasolina", bote: "Cais, tanque e canais do pântano", missoes: "História principal e serviços", moradores: "Quem vive na vila", loja: "O que o Bento vende e compra",
		circuitos: "Experiência e os 35 circuitos", raridades: "Bônus, chips, implantes e relíquias", controles: "Teclas e comandos dos terminais", coop: "O que é do grupo e o que é de cada um", novidades: "O que entrou no jogo", apoiar: "Apoio opcional pelo LivePix", futuro: "Ideias anotadas para depois",
	};

	const paginas = {
		inicio: () => `<div class="abertura"><img src="fotos/vila.webp" alt="Vila do Cais ao anoitecer, com lampiões acesos, fogueira e barracas na areia" width="1280" height="720"><div><h1>Wildrust <span class="provisorio">(nome provisório)</span></h1><p>${rico(T.resumo)}</p></div></div>
			<section class="download" aria-label="Download do jogo">
				<div>
					<h2>Baixar o jogo</h2>
					<p>Versão pronta para Windows. Extraia a pasta inteira e abra o executável do jogo. Quando sair novidade, o menu inicial avisa para atualizar.</p>
				</div>
				<div class="acoes">
					<a class="botao-primario" href="https://github.com/LukazAlvez/wildrust-versoes/raw/main/Wildrust.zip">Baixar para Windows (.zip)</a>
					<a class="botao-sec" href="https://github.com/LukazAlvez/wildrust-versoes" target="_blank" rel="noopener">Ver no GitHub</a>
					<a class="botao-sec" href="#apoiar">Apoiar o projeto</a>
				</div>
			</section>
			<h2>Primeiros passos</h2><ol>${T.comeco.map(p => `<li>${rico(p)}</li>`).join("")}</ol>
			<h2>Tudo na wiki</h2><ul class="secoes">${MENU.flatMap(g => g[1]).filter(p => SOBRE[p[0]]).map(([id, nome]) => `<li><a href="#${id}"><b>${e(nome)}</b>${e(SOBRE[id])}</a></li>`).join("")}</ul>
			<h2>Novidades</h2><h3>${e(T.novidades[0][0])}</h3><ul>${T.novidades[0][1].map(x => `<li>${rico(x)}</li>`).join("")}</ul><p><a href="#novidades">Ver todas as novidades</a></p>`,

		apoiar: () => `<h1>Apoiar o projeto</h1>
			<p><strong>Wildrust</strong> (nome provisório) é um jogo gratuito e feito de forma independente. Se você está curtindo jogar e quiser ajudar a manter o desenvolvimento vivo, qualquer apoio faz diferença.</p>
			<section class="download" aria-label="Apoiar pelo LivePix">
				<div>
					<h2>Apoiar pelo LivePix</h2>
					<p>Contribuição avulsa e 100% opcional via Pix, sem precisar criar conta. Não dá vantagem dentro do jogo: é só uma força para continuar criando.</p>
				</div>
				<div class="acoes">
					<a class="botao-primario" href="https://livepix.gg/wildrust" target="_blank" rel="noopener">Apoiar no LivePix</a>
				</div>
			</section>
			<p class="fraco">Link direto: <a href="https://livepix.gg/wildrust" target="_blank" rel="noopener">livepix.gg/wildrust</a>. Você também encontra essa opção no menu inicial do jogo.</p>`,

		itens: () => `<h1>Itens</h1>${filtro([["", "Todos"], ...GRUPOS])}${GRUPOS.map(([g, nome]) => `<section data-g="${g}"><h2>${e(nome)}</h2><ul class="grade">${W.itens.filter(i => i.grupo === g).map(cartao).join("")}</ul></section>`).join("")}`,

		armas: () => {
			const cols = perto => [
				["Arma", a => lkItem(a.id)], ["Tier", a => a.tier, 1], ["Dano", a => n(a.dano) + (a.golpes && new Set(a.golpes).size > 1 ? `<div class="fraco">${a.golpes.join(", ")}</div>` : ""), 1],
				["Contra máquinas", a => a.maquinas ? a.maquinas + "%" : "", 1], ["Alcance", a => a.alcance ? n(a.alcance) + " m" : "", 1],
				...(perto ? [["Mãos", a => a.maos, 1], ["Fôlego", a => a.folego, 1]] : [["Tiros", a => a.pente || "", 1], ["Recarga", a => a.recarga ? n(a.recarga) + " s" : "", 1], ["Chama inimigos", a => a.ruido === undefined ? "" : a.ruido ? a.ruido + " m" : "silenciosa", 1]]),
				["Destaque", a => especiais(a).join(". ")],
			];
			return `<h1>Armas</h1><p>O tier vai de 1 (sucata) a 4 (voltaico). Balas e lâminas são fracas contra blindagem; marreta, maça e armas voltaicas são fortes. Um tiro só chama os inimigos que estão até a distância mostrada, mais ou menos o que cabe na tela; caça, pássaros e cavalos fogem de bem mais longe.</p>
				<h2>Corpo a corpo</h2>${tabela(cols(true), W.armas.filter(a => !a.longe))}<h2>De longe</h2>${tabela(cols(false), W.armas.filter(a => a.longe))}
				<h2>Munição e baterias</h2><ul class="grade">${W.itens.filter(i => i.grupo === "municao").map(cartao).join("")}</ul>`;
		},

		armaduras: () => `<h1>Armaduras</h1><p>Capacete, peito e pernas se misturam, e a defesa das peças soma até ${V.defesa_max}%. Quanto maior o tier, mais encaixes para módulos e menos a peça gasta. "Aguenta" conta golpes de 16 de dano, como o de um javali, até a peça nova arruinar. Peças barulhentas fazem os inimigos perceberem você de mais longe.</p>
			${tabela([["Peça", a => lkItem(a.id)], ["Linha", a => e(a.linha)], ["Tier", a => a.tier, 1], ["Defesa", a => a.protege + "%", 1], ["Encaixes", a => a.encaixes, 1], ["Aguenta", a => a.golpes + " golpes", 1], ["Barulho", a => a.ruido ? "+" + a.ruido + "%" : "nenhum", 1], ["Peso", a => n(a.peso) + " kg", 1]], W.armaduras)}
			<h2>Módulos</h2>${tabela([["Módulo", m => lkItem(m.id)], ["O que faz", m => e(item.get(m.id).desc)], ["Entra em", m => e(m.partes.join(", "))], ["Bateria", m => m.bateria ? "gasta" : "não usa"]], W.modulos)}
			<h2>Do ferro ao exotraje</h2><p>A sucata se monta na bancada. Ferro e aço derretem na <a href="#construcao">fornalha</a>, enchem um molde e terminam na bigorna. O equipamento militar só se acha. O exotraje gasta a peça de aço pronta e peças militares, e sem bateria deixa você lento.</p>`,

		receitas: () => `<h1>Receitas</h1><p>Abra o fabricador com C. O material só é gasto no fim. Receitas com projeto aparecem depois que você lê o projeto ou baixa em um terminal.</p>
			${filtro([["", "Todas"], ...Object.entries(LOCAL).map(([k, v]) => [k || "mao", v]), ["conserto", "Consertos"]])}
			${Object.entries(LOCAL).map(([k, v]) => `<section data-g="${k || "mao"}"><h2>${e(v)}</h2>${tabReceitas(W.receitas.filter(r => r.onde === k))}</section>`).join("")}
			<section data-g="conserto"><h2>Consertos</h2><p>${rico("Cada conserto devolve {conserto}% da condição.")}</p>${tabela([["Item", c => lkItem(c.item)], ["Material", c => custo(c.custo)], ["Onde", c => e(LOCAL[c.onde])]], W.consertos)}</section>`,

		construcao: () => `<h1>Construção</h1><p>Aperte B, escolha a peça com a roda do mouse, gire com R e coloque com o botão esquerdo. Não dá para construir na água nem dentro da vila.</p>
			${tabela([["Peça", c => `<b>${e(c.nome)}</b>`], ["Para que serve", c => e(c.desc)], ["Material", c => custo(c.custo)], ["Resistência", c => c.vida, 1]], W.construcoes)}`,

		criaturas: () => {
			const grupo = (nome, f) => `<h2>${nome}</h2><ul class="grade bichos">${W.criaturas.filter(f).map(cartaoBicho).join("")}</ul>`;
			const especial = c => c.boss;
			const [comum, vet, elite] = W.patentes;
			return `<h1>Criaturas</h1>${grupo("Bosses", especial)}${grupo("Hostis", c => c.hostil && !c.boss)}${grupo("Caça", c => !c.hostil)}
				<h2>Patentes</h2><p>Inimigos da floresta e dos abrigos podem nascer mais fortes. À noite e dentro dos abrigos a chance dobra. Elite sempre deixa um item sorteado e tem um efeito.</p>
				${tabela([["Patente", p => e(p.nome)], ["Chance", p => p.chance ? pct(p.chance) : "", 1], ["Vida", p => n(p.vida) + "x", 1], ["Dano", p => n(p.dano) + "x", 1], ["Experiência", p => n(p.xp) + "x", 1]], [comum, vet, elite])}
				${tabela([["Efeito de elite", p => `<span class="cor" style="color:${e(p.cor)}">${e(p.nome)}</span>`], ["O que faz", p => e(p.texto)]], W.poderes)}`;
		},

		regioes: () => `<h1>Regiões e lugares</h1><p>${rico("O mapa tem {mapa_km} km de lado: uma ilha central com quatro regiões, da mais calma no sul à mais perigosa no norte, e {ilhas} ilhas menores em volta. As ilhas menores ainda não são alcançáveis a pé. O traçado muda a cada mundo novo, a ordem das regiões não.")}</p>
			<figure class="mapa"><img src="fotos/mapa.webp" alt="Mapa do arquipélago desenhado à mão, com as quatro regiões, rios, canais do pântano, estradas e dez ilhas menores" width="902" height="902" loading="lazy"><figcaption>O mapa da tecla M, todo explorado. No jogo ele começa em branco.</figcaption></figure>
			${["forest_meadow", "toxic_swamp", "snowy_mountain", "machine_graveyard"].map(id => { const b = W.biomas.find(x => x.id === id), r = T.regioes[id]; return `<h2>${r.tier}. ${e(b.nome)}</h2><div class="lugar"><img src="fotos/${r.foto}.webp" alt="${e(b.nome)}" width="1280" height="720" loading="lazy"><div><p>${rico(r.texto)}</p><dl><dt>De dia</dt><dd class="num">${b.dia} °C</dd><dt>À noite</dt><dd class="num">${b.noite} °C</dd></dl><h3>Quem mora aqui</h3><p>${b.bichos.map(x => lkBicho(bicho.has(x[0]) ? x[0] : x[1])).join(", ")}${id === "forest_meadow" ? `, ${lkBicho("scavenger_bat")}, ${lkBicho("scavenger_archer")}` : ""}</p></div></div>`; }).join("")}
			<h2>Lugares</h2>${T.lugares.map(l => `<div class="lugar"><img src="fotos/${l.foto}.webp" alt="${e(l.nome)}" width="1280" height="720" loading="lazy"><div><h3>${e(l.nome)}</h3><p>${rico(l.texto)}</p></div></div>`).join("")}`,

		saque: () => {
			const grupo = (g, nome, extra = "") => `<h2>${nome}</h2>${extra}${tabela([["Lugar", s => `<b>${e(s.nome)}</b><div class="fraco">${s.volta < 0 ? "uma vez só" : `volta em ${s.volta} min`}</div>`], ["O que sai", s => `<div class="mats">${s.itens.map(l => `<span class="mat">${icone(l[0])}<span><a href="#item-${url(l[0])}">${e(nomeItem(l[0]))}</a> <span class="fraco num">${l[2] > 1 ? faixa(l[1], l[2]) + ", " : ""}${pct(l[3])}</span></span></span>`).join("")}</div>`]], W.saques.filter(s => s.grupo === g))}`;
			return `<h1>Onde achar</h1><p>Sucata, eletrônicos e pistões só saem com a <a href="#item-screwdriver">Chave de Fenda</a>. Couro pede uma faca ou facão na mão. O que você não consegue tirar fica guardado no lugar.</p>
				${grupo("mundo", "Pelo mundo")}${grupo("catadores", "Com os catadores")}${grupo("cidade", "Na cidade abandonada")}${grupo("ruinas", "Nas vilas, fazendas e destroços")}${grupo("abrigos", "Dentro dos abrigos", `<p>${rico("O que é raro só volta {abrigo_min} minutos depois do saque.")}</p>`)}`;
		},

		abrigos: () => `<h1>Abrigos</h1>${foto("abrigo", "Interior do Abrigo 07 visto de cima, com a entrada, o depósito e a sala do gerador", "Abrigo 07. O interior muda a cada entrada")}
			<p>São as dungeons da floresta: salas sorteadas a cada entrada, um boss e um cofre que só abre com o boss morto. As senhas têm quatro números e mudam a cada mundo.</p>
			${W.abrigos.map(a => { const t = T.abrigos[a.id]; return `<h2>${e(a.nome)}</h2><p>${rico(t.texto)}</p>${tabela([["Dado", l => l[0]], ["Valor", l => l[1]]], [["Boss", lkBicho(a.boss)], ["Andares", a.andares], ["Luz", a.escuro ? "escuro, com quadro de energia em cada andar" : "acesa"], ["Quem anda lá", a.inimigos.map(lkBicho).join(", ")], ["Senha", rico(t.senha)]])}`; }).join("")}
			<h2>Se você cair lá dentro</h2><p>Os seus itens vão para a porta quando o abrigo esvazia.</p>`,

		missoes: () => {
			const lista = p => W.missoes.filter(m => m.principal === p).map(m => `<h3>${e(m.nome)}</h3><p>${e(m.texto)}</p>${tabela([["Dado", l => l[0]], ["Valor", l => l[1]]], [["Quem dá", e(m.de)], ...(m.para !== m.de ? [["Entregar para", e(m.para)]] : []), ...(m.depois ? [["Depois de", e(m.depois)]] : []), ...(m.entrega.length ? [["Levar", custo(m.entrega)]] : []), ["Recompensa", custo(m.premio)]])}`).join("");
			return `<h1>Missões</h1><p>${rico("As missões são do grupo e aparecem no mural da vila. Cada uma também dá {xp_missao} de experiência.")}</p><h2>História</h2><p>Antes de todas, fale com Seu Nico e depois com Dalva.</p>${lista(true)}<h2>Serviços</h2>${lista(false)}`;
		},

		moradores: () => `<h1>Moradores</h1>${foto("vila", "Vila do Cais ao anoitecer")}${tabela([["Nome", m => `<b>${e(m.nome)}</b>`], ["Ofício", m => e(m.oficio)], ["Quem é", m => rico(T.moradores[m.id] || "")]], W.moradores)}`,

		loja: () => `<h1>Loja do Bento</h1><p>A moeda é a <a href="#item-scrap-metal">Sucata</a>. A loja abre quando o primeiro posto da rodovia fica livre, e o estoque volta a cada dia do jogo.</p>
			<h2>Ele vende</h2>${tabela([["Item", v => lkItem(v.item, v.n > 1 ? v.n : "")], ["Preço", v => v.preco, 1], ["Estoque por dia", v => v.estoque, 1], ["Postos livres", v => Math.max(1, v.postos), 1]], W.vende)}
			<h2>Ele compra</h2>${tabela([["Item", c => lkItem(c[0])], ["Paga por unidade", c => c[1], 1]], W.compra)}`,

		circuitos: () => `<h1>Níveis e circuitos</h1><p>${rico("O nível vai até {nivel_max}. Experiência vem de inimigos, para todos a até {grupo_m} m, e de missões. Cada nível dá um ponto para acender um circuito na árvore (tecla K). O último de cada ramo custa 2. Refazer a árvore custa uma [[item:power_cell]].")}</p>
			<div class="ramos">${W.circuitos.map(r => `<section style="--cor:${e(r.cor)}"><h3>${e(r.nome)}</h3><ol>${r.nos.map(x => `<li><b>${e(x.nome)}</b><div>${x.bonus.map(e).join("<br>")}</div><i>${e(x.memoria)}</i></li>`).join("")}</ol></section>`).join("")}</div>
			<h2>Experiência por nível</h2>${tabela([["Nível", l => l[0], 1], ["Experiência total", l => l[1], 1]], W.niveis.map((x, k) => [k + 1, x]))}`,

		raridades: () => `<h1>Raridades e chips</h1><p>Armas de verdade e armaduras achadas no mundo podem sair com bônus. As fabricadas são sempre comuns.</p>
			${tabela([["Raridade", r => `<span class="cor" style="color:${e(r.cor)}">${e(r.nome)}</span>`], ["Bônus", r => r.bonus, 1], ["Encaixes de chip", r => r.encaixes, 1], ...["No mundo", "Abrigo ou veterano", "Cofre ou elite", "Boss"].map((t, k) => [t, r => r.chances[k] ? n(r.chances[k]) + "%" : "0", 1])], W.raridades)}
			<h2>Relíquias</h2><p>Cada relíquia tem, além dos bônus, um efeito único.</p>${tabela([["Efeito", r => `<b>${e(r.nome)}</b>`], ["Sai em", r => e(r.em)], ["O que faz", r => e(r.texto)]], W.reliquias)}
			<h2>Chips</h2>${tabela([["Chip", c => lkItem(c.id)], ["Entra em", c => e(c.em)], ["Bônus", c => c.bonus.map(e).join("<br>")]], W.chips)}
			<h2>Implantes</h2><p>${rico("Só bosses deixam, com {implante}% de chance. Há um lugar para cada tipo, e o novo substitui o antigo, que se perde.")}</p>${tabela([["Implante", c => lkItem(c.id)], ["Tipo", c => e(c.parte)], ["Bônus", c => c.bonus.map(e).join("<br>")]], W.implantes)}
			<h2>Bônus possíveis</h2><p>Valores do tier 1. Cada tier acima soma um quarto.</p>${tabela([["Sai em", b => e(b.em)], ["Menor", b => e(b.min)], ["Maior", b => e(b.max)]], W.bonus)}`,

		novidades: () => `<h1>Novidades</h1>${T.novidades.map(([d, l]) => `<h2>${e(d)}</h2><ul>${l.map(x => `<li>${rico(x)}</li>`).join("")}</ul>`).join("")}`,
	};
	for (const id of Object.keys(T.paginas)) paginas[id] = () => escrita(id);

	function especiais(a) {
		const o = [];
		if (a.sangra) o.push(`Sangra por ${n(a.sangra)} s`);
		if (a.arremesso) o.push(`Arremesso: ${n(a.arremesso)} de dano`);
		if (a.surpresa) o.push(`De surpresa: ${n(a.surpresa)}x o dano`);
		if (a.pancada) o.push(`Pancada carregada: ${n(a.pancada)} em um raio de ${n(a.raio)} m`);
		if (a.bloqueia) o.push(`Bloqueia ${Math.round(a.bloqueia * 100)}% do golpe de frente`);
		if (a.saltos) o.push(`O raio salta para até ${a.saltos} alvos`);
		if (a.atordoa) o.push(`Desliga robôs por ${n(a.atordoa)} s`);
		if (a.derruba) o.push("Derruba");
		return o;
	}
	const filtro = opcoes => `<div class="filtros" role="group" aria-label="Filtrar">${opcoes.map(([g, nome], k) => `<button type="button" data-f="${g}" aria-pressed="${k === 0}">${e(nome)}</button>`).join("")}</div>`;

	function fichaItem(i) {
		const arma = W.armas.find(a => a.id === i.id), receitas = W.receitas.filter(r => r.sai === i.id), usa = W.receitas.filter(r => r.molde === i.id || r.custo.some(c => c[0] === i.id));
		const obras = W.construcoes.filter(c => c.custo.some(x => x[0] === i.id)), conserto = W.consertos.find(c => c.item === i.id), conserta = W.consertos.filter(c => c.custo.some(x => x[0] === i.id));
		const achar = origens(i.id), compra = W.compra.find(c => c[0] === i.id), extra = arma ? especiais(arma) : [];
		const dados = [["Peso", n(i.peso) + " kg"], ["Pilha", i.pilha], ["Espaço", i.tamanho.join(" x ")]];
		if (i.parte) dados.push(["Vai em", e(i.parte)]);
		if (i.desgaste) dados.push(["Gasta por uso", n(i.desgaste) + "%"]);
		if (arma) { dados.push(["Mãos", arma.maos]); if (arma.recarga) dados.push(["Recarga", n(arma.recarga) + " s"]); if (arma.alcance) dados.push(["Alcance", n(arma.alcance) + " m"]); if (arma.folego) dados.push(["Gasta de fôlego", arma.folego]); }
		if (compra) dados.push(["Bento paga", compra[1]]);
		const grupo = GRUPOS.find(g => g[0] === i.grupo);
		return `<p><a href="#itens">Itens</a> / ${e(grupo ? grupo[1] : "")}</p><h1>${e(i.nome)}</h1><div class="ficha"><div>
			<p>${e(i.desc)}</p>${i.efeitos.length ? `<ul class="selos">${i.efeitos.map(x => `<li>${e(x)}</li>`).join("")}</ul>` : ""}${extra.length ? `<p>${extra.join(". ")}.</p>` : ""}
			${arma && arma.municao ? `<h2>Usa</h2>${mats(arma.municao.map(m => [m, 1]))}` : ""}
			${receitas.length ? `<h2>Como fazer</h2>${tabReceitas(receitas)}` : ""}
			${achar.length ? `<h2>Onde achar</h2>${i.pede ? `<p>${i.pede === "faca" ? "Precisa de uma faca ou facão na mão." : `Precisa da <a href="#item-screwdriver">Chave de Fenda</a>.`}</p>` : ""}${tabela([["De onde", l => l[0]], ["Quantidade", l => l[1], 1], ["Chance", l => l[2], 1]], achar)}` : ""}
			${!receitas.length && !achar.length ? `<h2>Onde achar</h2><p>Nenhum lugar do jogo entrega este item hoje.</p>` : ""}
			${i.ensina ? `<h2>Ensina</h2>${tabReceitas(W.receitas.filter(r => r.projeto === i.ensina))}` : ""}
			${usa.length ? `<h2>Usado em</h2>${tabReceitas(usa)}` : ""}
			${obras.length ? `<h2>Construções</h2>${tabela([["Peça", c => `<a href="#construcao">${e(c.nome)}</a>`], ["Material", c => custo(c.custo)]], obras)}` : ""}
			${conserto ? `<h2>Conserto</h2>${tabela([["Material", c => custo(c.custo)], ["Onde", c => e(LOCAL[c.onde])]], [conserto])}` : ""}
			${conserta.length ? `<h2>Conserta</h2>${mats(conserta.map(c => [c.item, 1]))}` : ""}
			</div><aside><img src="icones/${e(i.id)}.webp" alt="${e(i.nome)}"><dl>${dados.map(d => `<dt>${d[0]}</dt><dd class="num">${d[1]}</dd>`).join("")}</dl></aside></div>`;
	}

	function fichaBicho(c) {
		const onde = W.biomas.filter(b => b.bichos.some(x => x[0] === c.id)).map(b => `<a href="#regioes">${e(b.nome)}</a>`).concat(W.abrigos.filter(a => a.boss === c.id || a.inimigos.includes(c.id)).map(a => `<a href="#abrigos">${e(a.nome)}</a>`));
		if (c.id.startsWith("scavenger")) onde.push('<a href="#regioes">Acampamentos, postos e Serraria</a>');
		if (c.id === "serrote") onde.push('<a href="#regioes">Serraria</a>');
		if (c.id === "giant_boar") onde.push('<a href="#regioes">Toca, ao norte da floresta</a>');
		if (c.id === "elite_boar") onde.push('<a href="#regioes">Covil na floresta</a>');
		const dados = [["Vida", c.vida], ["Tipo", c.maquina ? "Máquina" : c.bolsos ? "Gente" : "Fera"], ["Velocidade", n(c.corre) + " m/s"], ["Percebe a", n(c.percebe) + " m"], ["Experiência", c.xp]];
		return `<p><a href="#criaturas">Criaturas</a>${c.boss ? " / Boss" : ""}</p><h1>${e(c.nome)}</h1><div class="ficha"><div>
			${(T.criaturas[c.id] || []).map(t => `<p>${rico(t)}</p>`).join("")}${c.hostil ? "" : "<p>Não ataca.</p>"}
			${onde.length ? `<h2>Onde fica</h2><p>${onde.join(", ")}</p>` : ""}
			${c.golpes.length ? `<h2>Golpes</h2>${tabela([["Golpe", g => e(g[0])], ["Dano", g => g[1], 1]], c.golpes)}${c.radiacao ? `<p>Cada golpe também soma ${c.radiacao} de radiação.</p>` : ""}` : ""}
			<h2>O que deixa</h2>${tabela([["Item", l => lkItem(l[0])], ["Quantidade", l => faixa(l[1], l[2]), 1], ["Chance", l => pct(l[3]), 1]], [...c.loot, ...(c.cartao ? [[c.cartao, 1, 1, 1]] : [])])}
			${c.boss ? `<p>${rico("Cada jogador perto da luta também recebe uma arma ou armadura sorteada, um chip e, com {implante}% de chance, um implante.")}</p>` : ""}${c.patente ? '<p>Pode nascer <a href="#criaturas">veterano ou elite</a>.</p>' : ""}
			</div><aside class="bicho"><img src="criaturas/${e(c.id)}.webp" alt="${e(c.nome)}"><dl>${dados.map(d => `<dt>${d[0]}</dt><dd class="num">${d[1]}</dd>`).join("")}</dl></aside></div>`;
	}

	// --- Navegação ------------------------------------------------------------------
	const PAI = { item: "itens", criatura: "criaturas" };
	menu.innerHTML = MENU.map(([g, l]) => `<div><h2>${e(g)}</h2>${l.map(([id, nome]) => `<a href="#${id}">${e(nome)}</a>`).join("")}</div>`).join("");
	const porUrl = new Map([...W.itens.map(i => ["item-" + url(i.id), () => fichaItem(i)]), ...W.criaturas.map(c => ["criatura-" + url(c.id), () => fichaBicho(c)])]);
	let primeira = true;
	function abrir() {
		const rota = decodeURIComponent(location.hash.slice(1)) || "inicio";
		if (rota === "conteudo") return main.focus();
		const pagina = porUrl.get(rota) || (Object.hasOwn(paginas, rota) ? paginas[rota] : null);
		main.innerHTML = (pagina ? pagina() : `<h1>Página não encontrada</h1><p>Este endereço não existe na wiki. Use a busca ou volte ao <a href="#inicio">início</a>.</p>`)
			+ `<footer>Os números desta wiki saem direto dos dados do jogo. Última novidade registrada: ${e(T.novidades[0][0])}. · <a href="https://github.com/LukazAlvez/wildrust-versoes" target="_blank" rel="noopener">Baixar no GitHub</a> · <a href="#apoiar">Apoiar o projeto</a></footer>`;
		const atual = PAI[rota.split("-")[0]] || rota;
		for (const a of menu.querySelectorAll("a")) a.getAttribute("href") === "#" + atual ? a.setAttribute("aria-current", "page") : a.removeAttribute("aria-current");
		mostrarMenu(false);
		scrollTo(0, 0);
		if (!primeira) main.focus({ preventScroll: true });
		primeira = false;
	}
	const mostrarMenu = v => { menu.classList.toggle("aberto", v); botaoMenu.setAttribute("aria-expanded", v); };
	botaoMenu.addEventListener("click", () => mostrarMenu(!menu.classList.contains("aberto")));
	main.addEventListener("click", ev => {
		const b = ev.target.closest("button[data-f]");
		if (!b) return;
		for (const o of b.parentElement.children) o.setAttribute("aria-pressed", o === b);
		for (const s of main.querySelectorAll("section[data-g]")) s.hidden = b.dataset.f !== "" && s.dataset.g !== b.dataset.f;
	});

	// --- Busca ------------------------------------------------------------------------
	const limpo = t => t.normalize("NFD").replace(/[\u0300-\u036f]/g, "").toLowerCase();
	const indice = [
		...MENU.flatMap(g => g[1]).map(([id, nome]) => ({ nome, tipo: "Página", href: id, mais: SOBRE[id] || "" })),
		...W.criaturas.map(c => ({ nome: c.nome, tipo: c.boss ? "Boss" : "Criatura", href: "criatura-" + url(c.id), mais: "" })),
		...W.itens.map(i => ({ nome: i.nome, tipo: (GRUPOS.find(g => g[0] === i.grupo) || ["", "Item"])[1], href: "item-" + url(i.id), mais: i.desc })),
		...W.missoes.map(m => ({ nome: m.nome, tipo: "Missão", href: "missoes", mais: m.texto })), ...W.construcoes.map(c => ({ nome: c.nome, tipo: "Construção", href: "construcao", mais: c.desc })),
		...T.lugares.map(l => ({ nome: l.nome, tipo: "Lugar", href: "regioes", mais: l.texto })), ...W.moradores.map(m => ({ nome: m.nome, tipo: "Morador", href: "moradores", mais: m.oficio })), ...W.abrigos.map(a => ({ nome: a.nome, tipo: "Abrigo", href: "abrigos", mais: "bunker dungeon" })),
		...W.circuitos.flatMap(r => r.nos.map(x => ({ nome: x.nome, tipo: "Circuito", href: "circuitos", mais: r.nome + " " + x.bonus.join(" ") }))),
	].map(x => ({ ...x, a: limpo(x.nome), b: limpo(x.mais + " " + x.tipo) }));
	let marcado = -1;
	function fechar() { achados.hidden = true; campo.setAttribute("aria-expanded", "false"); campo.removeAttribute("aria-activedescendant"); marcado = -1; }
	function buscar() {
		const q = limpo(campo.value.trim());
		if (!q) return fechar();
		const nota = x => x.a.startsWith(q) ? 0 : x.a.includes(" " + q) ? 1 : x.a.includes(q) ? 2 : x.b.includes(q) ? 3 : 9;
		const r = indice.map(x => [nota(x), x]).filter(x => x[0] < 9).sort((p, s) => p[0] - s[0]).slice(0, 12);
		achados.innerHTML = r.length ? r.map(([, x], k) => `<li role="option" id="achado-${k}" aria-selected="false"><a href="#${x.href}" tabindex="-1"><span>${e(x.nome)}</span><small>${e(x.tipo)}</small></a></li>`).join("") : `<li class="vazio">Nada encontrado para "${e(campo.value.trim())}".</li>`;
		achados.hidden = false; campo.setAttribute("aria-expanded", "true"); marcado = -1;
	}
	campo.addEventListener("input", buscar);
	campo.addEventListener("focus", buscar);
	campo.addEventListener("keydown", ev => {
		const l = [...achados.querySelectorAll("[role=option]")];
		if (ev.key === "Escape") return fechar();
		if (ev.key === "Enter" && l.length) { location.hash = l[Math.max(0, marcado)].firstElementChild.getAttribute("href"); campo.value = ""; fechar(); campo.blur(); return; }
		if (ev.key !== "ArrowDown" && ev.key !== "ArrowUp" || !l.length) return;
		ev.preventDefault();
		marcado = (marcado + (ev.key === "ArrowDown" ? 1 : -1) + l.length) % l.length;
		l.forEach((x, k) => { x.classList.toggle("ativo", k === marcado); x.setAttribute("aria-selected", k === marcado); });
		l[marcado].scrollIntoView({ block: "nearest" }); campo.setAttribute("aria-activedescendant", "achado-" + marcado);
	});
	achados.addEventListener("click", () => { campo.value = ""; fechar(); });
	document.addEventListener("click", ev => { if (!ev.target.closest(".busca")) fechar(); });
	addEventListener("hashchange", abrir);
	abrir();
}
