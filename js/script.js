// Dados do jogo
let musicas = [];
let albuns = [];

// Estado do jogo
let musicaDoDia = null;
let albumDoDia = null;
let tentativas = 0;
let tentativasAlbum = 0;
let maxTentativasAlbum = 5;

// ============================================================
// GERADOR PSEUDO-ALEATÓRIO DETERMINÍSTICO (LCG)
// Garante que TODO MUNDO no mesmo dia veja a mesma música,
// mas a ordem muda completamente a cada dia (sem agrupar por álbum).
// ============================================================
function criarRNG(seed) {
    let s = seed >>> 0; // converte para unsigned 32-bit
    return function() {
        // Linear Congruential Generator (parâmetros do glibc)
        s = (s * 1103515245 + 12345) >>> 0;
        return (s >>> 16) / 32768; // retorna valor entre 0 e 1
    };
}

function embaralharDeterministico(array, seed) {
    const rng = criarRNG(seed);
    const arr = [...array]; // cópia para não mutar o original
    // Fisher-Yates shuffle
    for (let i = arr.length - 1; i > 0; i--) {
        const j = Math.floor(rng() * (i + 1));
        [arr[i], arr[j]] = [arr[j], arr[i]];
    }
    return arr;
}

// Carregar dados dos arquivos JSON
async function carregarDados() {
    try {
        const responseMusicas = await fetch('data/musicas.json');
        musicas = await responseMusicas.json();
        
        const responseAlbuns = await fetch('data/albuns.json');
        albuns = await responseAlbuns.json();
        
        selecionarDoDia();
        
        // Adicionar eventos de input para filtrar datalist em tempo real
        const inputMusica = document.getElementById('input-musica');
        const inputAlbum = document.getElementById('input-album');
        
        if (inputMusica) {
            inputMusica.addEventListener('input', function() {
                preencherListaMusicas(this.value);
            });
        }
        
        if (inputAlbum) {
            inputAlbum.addEventListener('input', function() {
                preencherListaAlbuns(this.value);
            });
        }
    } catch (error) {
        console.error('Erro ao carregar dados:', error);
        alert('Erro ao carregar dados do jogo. Verifique se os arquivos JSON estão na pasta /data');
    }
}

// Selecionar música/álbum do dia com embaralhamento determinístico
function selecionarDoDia() {
    const hoje = new Date();
    // Cria um seed único para o dia (YYYYMMDD como número)
    const seed = hoje.getFullYear() * 10000 + (hoje.getMonth() + 1) * 100 + hoje.getDate();
    
    // Embaralha as músicas de forma determinística baseada na data
    const musicasEmbaralhadas = embaralharDeterministico(musicas, seed);
    musicaDoDia = musicasEmbaralhadas[0];
    
    // Embaralha os álbuns também (com seed diferente para não coincidir)
    const albunsEmbaralhados = embaralharDeterministico(albuns, seed + 7919); // número primo para variar
    albumDoDia = albunsEmbaralhados[0];
    
    console.log('🎵 Música do dia:', musicaDoDia.titulo);
    console.log('💿 Álbum do dia:', albumDoDia.nome);
}

// Navegação
function voltarMenu() {
    document.getElementById('menu-principal').style.display = 'block';
    document.getElementById('modo-clasico').classList.remove('ativo');
    document.getElementById('modo-album').classList.remove('ativo');
}

function iniciarModoClassico() {
    document.getElementById('menu-principal').style.display = 'none';
    document.getElementById('modo-clasico').classList.add('ativo');
    tentativas = 0;
    document.getElementById('grid-dicas').innerHTML = '';
    document.getElementById('input-musica').value = '';
    document.getElementById('btn-tentar').disabled = false;
    document.getElementById('lista-musicas').innerHTML = '';
}

function iniciarModoAlbum() {
    document.getElementById('menu-principal').style.display = 'none';
    document.getElementById('modo-album').classList.add('ativo');
    tentativasAlbum = 0;
    atualizarZoomAlbum();
    document.getElementById('input-album').value = '';
    document.getElementById('btn-tentar-album').disabled = false;
    document.getElementById('resultado-album').innerHTML = '';
    document.getElementById('lista-albuns').innerHTML = '';
}

// Lógica do Modo Clássico
function fazerTentativa() {
    const input = document.getElementById('input-musica');
    const tituloTentativa = input.value.trim();
    
    if (!tituloTentativa) {
        alert('Digite o nome de uma música!');
        return;
    }

    const musicaTentativa = musicas.find(m => m.titulo.toLowerCase() === tituloTentativa.toLowerCase());
    
    if (!musicaTentativa) {
        alert('Música não encontrada! Verifique o nome na lista de sugestões.');
        return;
    }

    tentativas++;
    
    // Cria a linha única com nome da música + 6 dicas
    const linha = document.createElement('div');
    linha.className = 'linha-tentativa';
    
    // Coluna 1: Nome da música chutada
    const celulaNome = document.createElement('div');
    celulaNome.className = 'celula-nome';
    celulaNome.textContent = musicaTentativa.titulo;
    linha.appendChild(celulaNome);
    
    // Colunas 2-7: As 6 dicas
    linha.appendChild(criarDica('Compositor', musicaTentativa.compositor, musicaDoDia.compositor, 'texto'));
    linha.appendChild(criarDica('Ano', musicaTentativa.ano, musicaDoDia.ano, 'numero'));
    linha.appendChild(criarDica('Parada UK', musicaTentativa.parada_uk, musicaDoDia.parada_uk, 'numero'));
    linha.appendChild(criarDica('Vocalistas', musicaTentativa.vocalistas, musicaDoDia.vocalistas, 'array'));
    linha.appendChild(criarDica('Duração', musicaTentativa.duracao_segundos, musicaDoDia.duracao_segundos, 'numero'));
    linha.appendChild(criarDica('BPM', musicaTentativa.bpm, musicaDoDia.bpm, 'numero'));
    
    document.getElementById('grid-dicas').appendChild(linha);
    
    input.value = '';
    document.getElementById('lista-musicas').innerHTML = '';
    
    // Verificar se acertou (tentativas ilimitadas)
    if (musicaTentativa.titulo === musicaDoDia.titulo) {
        document.getElementById('btn-tentar').disabled = true;
        setTimeout(() => {
            alert(`🎉 Parabéns! Você acertou em ${tentativas} tentativa(s)! A música era: ${musicaDoDia.titulo}`);
        }, 500);
    }
}

function criarDica(label, valorTentativa, valorCorreto, tipo) {
    const div = document.createElement('div');
    let cor, seta = '';
    
    if (tipo === 'texto') {
        if (valorTentativa === valorCorreto) {
            cor = 'dica-verde';
        } else {
            cor = 'dica-vermelho';
        }
    } else if (tipo === 'numero') {
        if (valorTentativa === valorCorreto) {
            cor = 'dica-verde';
        } else if (valorTentativa < valorCorreto) {
            cor = 'dica-vermelho';
            seta = '↑';
        } else {
            cor = 'dica-vermelho';
            seta = '↓';
        }
    } else if (tipo === 'array') {
        const intersecao = valorTentativa.filter(v => valorCorreto.includes(v));
        if (intersecao.length === valorCorreto.length && intersecao.length === valorTentativa.length) {
            cor = 'dica-verde';
        } else if (intersecao.length > 0) {
            cor = 'dica-amarelo';
        } else {
            cor = 'dica-vermelho';
        }
    }
    
    div.className = `dica ${cor}`;
    
    let valorDisplay = valorTentativa;
    if (Array.isArray(valorTentativa)) {
        valorDisplay = valorTentativa.join(', ');
    } else if (label === 'Duração') {
        valorDisplay = `${valorTentativa}s`;
    }
    
    div.innerHTML = `
        <div class="dica-label">${label}</div>
        <div class="dica-valor">${valorDisplay} <span class="dica-seta">${seta}</span></div>
    `;
    
    return div;
}

// Lógica do Modo Álbum
function atualizarZoomAlbum() {
    const img = document.getElementById('album-img');
    img.src = albumDoDia.imagem;
    
    const zoom = Math.max(10, 100 - (tentativasAlbum * 20));
    img.style.transform = `scale(${zoom / 100})`;
    
    document.getElementById('tentativa-atual').textContent = tentativasAlbum + 1;
    document.getElementById('album-tipo').textContent = `${albumDoDia.tipo} • ${albumDoDia.ano}`;
}

function fazerTentativaAlbum() {
    const input = document.getElementById('input-album');
    const albumTentativa = input.value.trim();
    
    if (!albumTentativa) {
        alert('Digite o nome de um álbum!');
        return;
    }

    // Normaliza para comparação (remove acentos, minúsculas, caracteres especiais)
    const normalizar = (str) => str
        .toLowerCase()
        .normalize("NFD")
        .replace(/[\u0300-\u036f]/g, "")
        .replace(/[^a-z0-9\s]/g, "");
    
    // COMPARA COM O ÁLBUM DO DIA
    const acertou = normalizar(albumTentativa) === normalizar(albumDoDia.nome);

    tentativasAlbum++;
    
    if (acertou) {
        document.getElementById('btn-tentar-album').disabled = true;
        document.getElementById('resultado-album').innerHTML = `
            <div class="resultado resultado-acertou">
                🎉 Acertou! Era: ${albumDoDia.nome} (${albumDoDia.tipo}, ${albumDoDia.ano})
            </div>
        `;
        document.getElementById('album-img').style.transform = 'scale(1)';
    } else if (tentativasAlbum >= maxTentativasAlbum) {
        document.getElementById('btn-tentar-album').disabled = true;
        document.getElementById('resultado-album').innerHTML = `
            <div class="resultado resultado-errou">
                😔 Você esgotou as tentativas! Era: ${albumDoDia.nome} (${albumDoDia.tipo})
            </div>
        `;
        document.getElementById('album-img').style.transform = 'scale(1)';
    } else {
        atualizarZoomAlbum();
        input.value = '';
        document.getElementById('lista-albuns').innerHTML = '';
    }
}

// Preencher lista de músicas apenas quando digitar
function preencherListaMusicas(filtro = '') {
    const datalist = document.getElementById('lista-musicas');
    datalist.innerHTML = '';
    
    if (filtro.length < 2) return;
    
    const musicasFiltradas = musicas.filter(m => 
        m.titulo.toLowerCase().includes(filtro.toLowerCase())
    );
    
    musicasFiltradas.forEach(m => {
        const option = document.createElement('option');
        option.value = m.titulo;
        datalist.appendChild(option);
    });
}

// Preencher lista de álbuns apenas quando digitar
function preencherListaAlbuns(filtro = '') {
    const datalist = document.getElementById('lista-albuns');
    datalist.innerHTML = '';
    
    if (filtro.length < 2) return;
    
    const albunsFiltrados = albuns.filter(a => 
        a.nome.toLowerCase().includes(filtro.toLowerCase())
    );
    
    albunsFiltrados.forEach(a => {
        const option = document.createElement('option');
        option.value = a.nome;
        datalist.appendChild(option);
    });
}

// Inicializar
carregarDados();
// Dados do jogo
let musicas = [];
let albuns = [];

// Estado do jogo
let musicaDoDia = null;
let albumDoDia = null;
let tentativas = 0;
let tentativasAlbum = 0;
let maxTentativasAlbum = 5;

// Carregar dados dos arquivos JSON
async function carregarDados() {
    try {
        const responseMusicas = await fetch('data/musicas.json');
        musicas = await responseMusicas.json();
        
        const responseAlbuns = await fetch('data/albuns.json');
        albuns = await responseAlbuns.json();
        
        selecionarDoDia();
        
        // Adicionar eventos de input para filtrar datalist em tempo real
        const inputMusica = document.getElementById('input-musica');
        const inputAlbum = document.getElementById('input-album');
        
        if (inputMusica) {
            inputMusica.addEventListener('input', function() {
                preencherListaMusicas(this.value);
            });
        }
        
        if (inputAlbum) {
            inputAlbum.addEventListener('input', function() {
                preencherListaAlbuns(this.value);
            });
        }
    } catch (error) {
        console.error('Erro ao carregar dados:', error);
        alert('Erro ao carregar dados do jogo. Verifique se os arquivos JSON estão na pasta /data');
    }
}

// Selecionar música/álbum do dia baseado na data
function selecionarDoDia() {
    const hoje = new Date();
    const diaDoAno = Math.floor((hoje - new Date(hoje.getFullYear(), 0, 0)) / (1000 * 60 * 60 * 24));
    
    const indiceMusica = diaDoAno % musicas.length;
    musicaDoDia = musicas[indiceMusica];
    
    const indiceAlbum = diaDoAno % albuns.length;
    albumDoDia = albuns[indiceAlbum];
}

// Navegação
function voltarMenu() {
    document.getElementById('menu-principal').style.display = 'block';
    document.getElementById('modo-clasico').classList.remove('ativo');
    document.getElementById('modo-album').classList.remove('ativo');
}

function iniciarModoClassico() {
    document.getElementById('menu-principal').style.display = 'none';
    document.getElementById('modo-clasico').classList.add('ativo');
    tentativas = 0;
    document.getElementById('grid-dicas').innerHTML = '';
    document.getElementById('input-musica').value = '';
    document.getElementById('btn-tentar').disabled = false;
    document.getElementById('lista-musicas').innerHTML = '';
}

function iniciarModoAlbum() {
    document.getElementById('menu-principal').style.display = 'none';
    document.getElementById('modo-album').classList.add('ativo');
    tentativasAlbum = 0;
    atualizarZoomAlbum();
    document.getElementById('input-album').value = '';
    document.getElementById('btn-tentar-album').disabled = false;
    document.getElementById('resultado-album').innerHTML = '';
    document.getElementById('lista-albuns').innerHTML = '';
}

// Lógica do Modo Clássico
function fazerTentativa() {
    const input = document.getElementById('input-musica');
    const tituloTentativa = input.value.trim();
    
    if (!tituloTentativa) {
        alert('Digite o nome de uma música!');
        return;
    }

    const musicaTentativa = musicas.find(m => m.titulo.toLowerCase() === tituloTentativa.toLowerCase());
    
    if (!musicaTentativa) {
        alert('Música não encontrada! Verifique o nome na lista de sugestões.');
        return;
    }

    tentativas++;
    
    // Gerar feedback (6 dicas: sem álbum)
    const linha = document.createElement('div');
    linha.className = 'linha-tentativa';
    
    linha.appendChild(criarDica('Compositor', musicaTentativa.compositor, musicaDoDia.compositor, 'texto'));
    linha.appendChild(criarDica('Ano', musicaTentativa.ano, musicaDoDia.ano, 'numero'));
    linha.appendChild(criarDica('Parada UK', musicaTentativa.parada_uk, musicaDoDia.parada_uk, 'numero'));
    linha.appendChild(criarDica('Vocalistas', musicaTentativa.vocalistas, musicaDoDia.vocalistas, 'array'));
    linha.appendChild(criarDica('Duração', musicaTentativa.duracao_segundos, musicaDoDia.duracao_segundos, 'numero'));
    linha.appendChild(criarDica('BPM', musicaTentativa.bpm, musicaDoDia.bpm, 'numero'));
    
    document.getElementById('grid-dicas').appendChild(linha);
    
    input.value = '';
    document.getElementById('lista-musicas').innerHTML = '';
    
    // Verificar se acertou (tentativas ilimitadas)
    if (musicaTentativa.titulo === musicaDoDia.titulo) {
        document.getElementById('btn-tentar').disabled = true;
        setTimeout(() => {
            alert(`🎉 Parabéns! Você acertou em ${tentativas} tentativa(s)! A música era: ${musicaDoDia.titulo}`);
        }, 500);
    }
}

function criarDica(label, valorTentativa, valorCorreto, tipo) {
    const div = document.createElement('div');
    let cor, seta = '';
    
    if (tipo === 'texto') {
        if (valorTentativa === valorCorreto) {
            cor = 'dica-verde';
        } else {
            cor = 'dica-vermelho';
        }
    } else if (tipo === 'numero') {
        if (valorTentativa === valorCorreto) {
            cor = 'dica-verde';
        } else if (valorTentativa < valorCorreto) {
            cor = 'dica-vermelho';
            seta = '↑';
        } else {
            cor = 'dica-vermelho';
            seta = '↓';
        }
    } else if (tipo === 'array') {
        const intersecao = valorTentativa.filter(v => valorCorreto.includes(v));
        if (intersecao.length === valorCorreto.length && intersecao.length === valorTentativa.length) {
            cor = 'dica-verde';
        } else if (intersecao.length > 0) {
            cor = 'dica-amarelo';
        } else {
            cor = 'dica-vermelho';
        }
    }
    
    div.className = `dica ${cor}`;
    
    let valorDisplay = valorTentativa;
    if (Array.isArray(valorTentativa)) {
        valorDisplay = valorTentativa.join(', ');
    } else if (label === 'Duração') {
        valorDisplay = `${valorTentativa}s`;
    }
    
    div.innerHTML = `
        <div class="dica-label">${label}</div>
        <div class="dica-valor">${valorDisplay} <span class="dica-seta">${seta}</span></div>
    `;
    
    return div;
}

// Lógica do Modo Álbum
// Níveis de zoom: tentativa 1 = 5x (recorte pequeno), 5 = 1x (imagem toda)
const niveisZoom = [5, 3, 2, 1.5, 1];

function atualizarZoomAlbum() {
    const img = document.getElementById('album-img');
    img.src = albumDoDia.imagem;

    // Índice baseado nas tentativas já feitas (0 = primeira tentativa)
    const nivel = niveisZoom[Math.min(tentativasAlbum, niveisZoom.length - 1)];

    // Ponto de recorte fixo por dia (seed pela data) pra variar qual
    // detalhe aparece de início — senão seria sempre o centro
    const seed = new Date().toDateString();
    let hash = 0;
    for (let i = 0; i < seed.length; i++) {
        hash = ((hash << 5) - hash) + seed.charCodeAt(i);
        hash |= 0;
    }
    const originX = 20 + (Math.abs(hash) % 61);       // entre 20% e 80%
    const originY = 20 + (Math.abs(hash >> 8) % 61);  // entre 20% e 80%

    img.style.setProperty('--zoom', nivel);
    img.style.setProperty('--origin-x', originX + '%');
    img.style.setProperty('--origin-y', originY + '%');

    document.getElementById('tentativa-atual').textContent = tentativasAlbum + 1;
}
function fazerTentativaAlbum() {
    const input = document.getElementById('input-album');
    const albumTentativa = input.value.trim();
    
    if (!albumTentativa) {
        alert('Digite o nome de um álbum!');
        return;
    }

    // Normaliza para comparação (remove acentos, minúsculas, caracteres especiais)
    const normalizar = (str) => str
        .toLowerCase()
        .normalize("NFD")
        .replace(/[\u0300-\u036f]/g, "")
        .replace(/[^a-z0-9\s]/g, "");
    
    // COMPARA COM O ÁLBUM DO DIA, não só se existe na lista
    const acertou = normalizar(albumTentativa) === normalizar(albumDoDia.nome);

    tentativasAlbum++;
    
    if (acertou) {
        document.getElementById('btn-tentar-album').disabled = true;
        document.getElementById('resultado-album').innerHTML = `
            <div class="resultado resultado-acertou">
                🎉 Acertou! Era: ${albumDoDia.nome} (${albumDoDia.tipo}, ${albumDoDia.ano})
            </div>
        `;
        document.getElementById('album-img').style.transform = 'scale(1)';
    } else if (tentativasAlbum >= maxTentativasAlbum) {
        document.getElementById('btn-tentar-album').disabled = true;
        document.getElementById('resultado-album').innerHTML = `
            <div class="resultado resultado-errou">
                😔 Você esgotou as tentativas! Era: ${albumDoDia.nome} (${albumDoDia.tipo})
            </div>
        `;
        document.getElementById('album-img').style.transform = 'scale(1)';
    } else {
        atualizarZoomAlbum();
        input.value = '';
        document.getElementById('lista-albuns').innerHTML = '';
    }
}
// Preencher lista de músicas apenas quando digitar
function preencherListaMusicas(filtro = '') {
    const datalist = document.getElementById('lista-musicas');
    datalist.innerHTML = '';
    
    if (filtro.length < 2) return;
    
    const musicasFiltradas = musicas.filter(m => 
        m.titulo.toLowerCase().includes(filtro.toLowerCase())
    );
    
    musicasFiltradas.forEach(m => {
        const option = document.createElement('option');
        option.value = m.titulo;
        datalist.appendChild(option);
    });
}

// Preencher lista de álbuns apenas quando digitar
function preencherListaAlbuns(filtro = '') {
    const datalist = document.getElementById('lista-albuns');
    datalist.innerHTML = '';
    
    if (filtro.length < 2) return;
    
    const albunsFiltrados = albuns.filter(a => 
        a.nome.toLowerCase().includes(filtro.toLowerCase())
    );
    
    albunsFiltrados.forEach(a => {
        const option = document.createElement('option');
        option.value = a.nome;
        datalist.appendChild(option);
    });
}

// Inicializaraaa
carregarDados();
