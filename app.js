const DB_KEY = 'itinox_pedidos_v1';
const SEQ_KEY = 'itinox_seq_2027';

function obterPedidos() {
    return JSON.parse(localStorage.getItem(DB_KEY) || '[]');
}

function salvarListaPedidos(lista) {
    localStorage.setItem(DB_KEY, JSON.stringify(lista));
}

function gerarProximoNumero() {
    let seq = parseInt(localStorage.getItem(SEQ_KEY) || '1', 10);
    return '2027-' + String(seq).padStart(4, '0');
}

function incrementarNumero() {
    let seq = parseInt(localStorage.getItem(SEQ_KEY) || '1', 10);
    localStorage.setItem(SEQ_KEY, String(seq + 1));
}

function iniciarFormulario() {
    document.getElementById('numPedido').value = gerarProximoNumero();
    document.getElementById('dataPedido').valueAsDate = new Date();
    document.getElementById('tabelaItens').innerHTML = '';
    adicionarLinha();
    calcularTotais();
}

function mudarAba(aba) {
    ['secNovo', 'secHistorico', 'secBackup'].forEach(id => {
        document.getElementById(id).classList.add('hidden');
    });
    ['tabNovo', 'tabHistorico', 'tabBackup'].forEach(id => {
        document.getElementById(id).classList.remove('active');
    });

    if (aba === 'novo') {
        document.getElementById('secNovo').classList.remove('hidden');
        document.getElementById('tabNovo').classList.add('active');
    } else if (aba === 'historico') {
        document.getElementById('secHistorico').classList.remove('hidden');
        document.getElementById('tabHistorico').classList.add('active');
        renderizarHistorico();
    } else {
        document.getElementById('secBackup').classList.remove('hidden');
        document.getElementById('tabBackup').classList.add('active');
    }
}

function adicionarLinha(q = 1, u = 'PÇ', c = '', d = '', p = '') {
    const tbody = document.getElementById('tabelaItens');
    const tr = document.createElement('tr');
    tr.innerHTML = `
        <td><input type="number" class="quant" value="${q}" min="0" step="any" oninput="calcularTotais()"></td>
        <td><input type="text" class="unid" value="${u}"></td>
        <td><input type="text" class="cod" value="${c}"></td>
        <td><input type="text" class="desc" value="${d}" placeholder="Item"></td>
        <td><input type="number" class="preco" value="${p}" min="0" step="0.01" placeholder="0,00" oninput="calcularTotais()"></td>
        <td style="text-align:right; font-weight:bold;" class="total-linha">R$ 0,00</td>
        <td style="text-align:center;"><button type="button" class="btn-del" onclick="this.closest('tr').remove(); calcularTotais();">X</button></td>
    `;
    tbody.appendChild(tr);
    calcularTotais();
}

function formatarMoeda(valor) {
    return 'R$ ' + valor.toFixed(2).replace('.', ',');
}

function calcularTotais() {
    let totalGeral = 0;
    document.querySelectorAll('#tabelaItens tr').forEach(tr => {
        const q = parseFloat(tr.querySelector('.quant').value) || 0;
        const p = parseFloat(tr.querySelector('.preco').value) || 0;
        const sub = q * p;
        tr.querySelector('.total-linha').innerText = formatarMoeda(sub);
        totalGeral += sub;
    });
    document.getElementById('totalGeral').innerText = formatarMoeda(totalGeral);
    return totalGeral;
}

function coletarDadosFormulario(status) {
    const itens = [];
    document.querySelectorAll('#tabelaItens tr').forEach(tr => {
        const desc = tr.querySelector('.desc').value.trim();
        const q = parseFloat(tr.querySelector('.quant').value) || 0;
        const p = parseFloat(tr.querySelector('.preco').value) || 0;
        if (desc || p > 0) {
            itens.push({
                quant: q,
                unid: tr.querySelector('.unid').value,
                cod: tr.querySelector('.cod').value,
                desc: desc,
                preco: p,
                total: q * p
            });
        }
    });

    return {
        numero: document.getElementById('numPedido').value,
        data: document.getElementById('dataPedido').value,
        vendedor: document.getElementById('vendedor').value,
        fornecedor: document.getElementById('fornecedor').value,
        cliente: document.getElementById('clienteNome').value.trim(),
        cnpj: document.getElementById('clienteCnpj').value,
        ie: document.getElementById('clienteIe').value,
        end: document.getElementById('clienteEnd').value,
        num: document.getElementById('clienteNum').value,
        bairro: document.getElementById('clienteBairro').value,
        mun: document.getElementById('clienteMun').value,
        est: document.getElementById('clienteEst').value,
        cep: document.getElementById('clienteCep').value,
        tel: document.getElementById('clienteTel').value,
        email: document.getElementById('clienteEmail').value,
        contato: document.getElementById('clienteContato').value,
        cond: document.getElementById('clienteCond').value,
        transp: document.getElementById('clienteTransp').value,
        lote: document.getElementById('loteInfo').value,
        itens: itens,
        totalGeral: calcularTotais(),
        status: status
    };
}

function salvarPedido(status) {
    const pedido = coletarDadosFormulario(status);
    if (!pedido.cliente) {
        alert('Por favor, preencha o nome do Cliente.');
        return null;
    }
    const lista = obterPedidos();
    const idx = lista.findIndex(p => p.numero === pedido.numero);
    if (idx >= 0) {
        lista[idx] = pedido;
    } else {
        lista.unshift(pedido);
        incrementarNumero();
    }
    salvarListaPedidos(lista);
    return pedido;
}

function finalizarEGerar() {
    const pedido = salvarPedido('Finalizado');
    if (!pedido) return;
    imprimirTalao(pedido);
    limparCampos();
    iniciarFormulario();
}

function finalizarImagem() {
    const pedido = salvarPedido('Finalizado');
    if (!pedido) return;
    gerarImagemTalao(pedido);
    limparCampos();
    iniciarFormulario();
}

function limparCampos() {
    [
        'clienteNome', 'clienteCnpj', 'clienteIe', 'clienteEnd', 'clienteNum',
        'clienteBairro', 'clienteMun', 'clienteEst', 'clienteCep', 'clienteTel',
        'clienteEmail', 'clienteContato', 'clienteCond', 'clienteTransp', 'loteInfo'
    ].forEach(id => {
        document.getElementById(id).value = '';
    });
}

// GERADOR DE IMAGEM PNG NATIVO (100% OFFLINE)
function gerarImagemTalao(p) {
    const canvas = document.createElement('canvas');
    const linhasExtras = Math.max(0, p.itens.length - 15);
    const width = 800;
    const height = 1130 + (linhasExtras * 28);
    canvas.width = width;
    canvas.height = height;
    const ctx = canvas.getContext('2d');

    // Fundo branco
    ctx.fillStyle = '#ffffff';
    ctx.fillRect(0, 0, width, height);

    // Borda principal
    ctx.strokeStyle = '#000000';
    ctx.lineWidth = 3;
    ctx.strokeRect(20, 20, width - 40, height - 40);

    const desenharRestante = () => {
        // Cabeçalho direito
        ctx.fillStyle = '#000000';
        ctx.beginPath();
        ctx.moveTo(360, 35);
        ctx.lineTo(360, 155);
        ctx.stroke();

        ctx.font = 'bold 13px Arial';
        ctx.fillText('CRIAÇÃO DE FERRAMENTAS PEQUENAS & MÉDIAS', 375, 55);
        ctx.font = '12px Arial';
        ctx.fillText('CONFECÇÃO DE ACESSÓRIOS & PEÇAS', 375, 75);
        ctx.fillText('CONVENCIONAIS / PERSONALIZADOS', 375, 92);

        ctx.font = 'bold 13px Arial';
        ctx.fillText('VENDEDOR: ' + (p.vendedor || ''), 375, 125);
        ctx.fillText('FORNECEDOR: ' + (p.fornecedor || ''), 375, 148);

        // Caixa Pedido Nº e Data
        ctx.lineWidth = 2;
        ctx.strokeRect(30, 165, width - 60, 38);
        ctx.font = 'bold 18px Arial';
        ctx.fillText('PEDIDO Nº: ' + p.numero, 45, 191);
        const dataFmt = p.data ? p.data.split('-').reverse().join('/') : '';
        ctx.fillText('DATA: ' + dataFmt, 540, 191);

        // Caixa Dados do Cliente
        ctx.strokeRect(30, 212, width - 60, 165);
        ctx.font = '13px Arial';
        let y = 235;
        ctx.fillText('CLIENTE: ' + (p.cliente || ''), 42, y); y += 24;
        ctx.fillText(`END: ${p.end || ''}   Nº: ${p.num || ''}   BAIRRO: ${p.bairro || ''}`, 42, y); y += 24;
        ctx.fillText(`MUNICÍPIO: ${p.mun || ''}   ESTADO: ${p.est || ''}   CEP: ${p.cep || ''}`, 42, y); y += 24;
        ctx.fillText(`CNPJ/CPF: ${p.cnpj || ''}   INSCR. EST.: ${p.ie || ''}`, 42, y); y += 24;
        ctx.fillText(`TEL/FAX: ${p.tel || ''}   E-MAIL: ${p.email || ''}`, 42, y); y += 24;
        ctx.fillText(`CONTATO: ${p.contato || ''}   CONDIÇÕES: ${p.cond || ''}   TRANSP.: ${p.transp || ''}`, 42, y);

        // Cabeçalho Tabela Itens
        let ty = 390;
        ctx.fillStyle = '#000000';
        ctx.fillRect(30, ty, width - 60, 30);
        ctx.fillStyle = '#ffffff';
        ctx.font = 'bold 12px Arial';
        ctx.fillText('QUANT.', 40, ty + 20);
        ctx.fillText('UNID.', 105, ty + 20);
        ctx.fillText('CÓDIGO', 165, ty + 20);
        ctx.fillText('DESCRIÇÃO', 245, ty + 20);
        ctx.fillText('UNITÁRIO', 555, ty + 20);
        ctx.fillText('TOTAL', 675, ty + 20);

        // Linhas da Tabela
        ty += 30;
        const totalLinhas = Math.max(15, p.itens.length);
        ctx.fillStyle = '#000000';
        ctx.lineWidth = 1;

        for (let i = 0; i < totalLinhas; i++) {
            ctx.strokeRect(30, ty, width - 60, 28);
            // Divisórias verticais
            [95, 155, 235, 545, 660].forEach(x => {
                ctx.beginPath();
                ctx.moveTo(x, ty);
                ctx.lineTo(x, ty + 28);
                ctx.stroke();
            });

            const it = p.itens[i];
            if (it) {
                ctx.font = '12px Arial';
                ctx.fillText(String(it.quant), 42, ty + 19);
                ctx.fillText(String(it.unid), 107, ty + 19);
                ctx.fillText(String(it.cod), 167, ty + 19);
                ctx.fillText(String(it.desc).substring(0, 42), 245, ty + 19);
                ctx.fillText(formatarMoeda(it.preco), 555, ty + 19);
                ctx.font = 'bold 12px Arial';
                ctx.fillText(formatarMoeda(it.total), 668, ty + 19);
            }
            ty += 28;
        }

        // Fechamento e Total
        ty += 12;
        ctx.lineWidth = 2;
        ctx.strokeRect(30, ty, width - 60, 110);
        ctx.font = 'italic 12px Arial';
        ctx.fillText('As mercadorias viajam por conta e risco do(s) comprador(es)', 45, ty + 25);

        ctx.strokeRect(45, ty + 45, 65, 30);
        ctx.font = 'bold 14px Arial';
        ctx.fillText('1ª VIA', 56, ty + 65);
        ctx.fillText('LOTE: ' + (p.lote || ''), 125, ty + 65);

        ctx.font = 'bold 20px Arial';
        ctx.fillText('TOTAL: ' + formatarMoeda(p.totalGeral), 520, ty + 35);

        ctx.lineWidth = 1;
        ctx.beginPath();
        ctx.moveTo(480, ty + 82);
        ctx.lineTo(745, ty + 82);
        ctx.stroke();
        ctx.font = '11px Arial';
        ctx.fillText('Assinatura do(s) Comprador(es)', 535, ty + 97);

        // Rodapé Oficial
        ty += 122;
        ctx.fillStyle = '#000000';
        ctx.fillRect(30, ty, width - 60, 36);
        ctx.fillStyle = '#ffffff';
        ctx.font = 'bold 15px Arial';
        ctx.fillText('ITINOX – Detalhes de bom gosto   |   11 94794-7432', 185, ty + 24);

        // Baixar Imagem PNG
        const link = document.createElement('a');
        const nomeLimpo = p.cliente.replace(/[^a-zA-Z0-9]/g, '_');
        link.download = `ITINOX_Pedido_${p.numero}_${nomeLimpo}.png`;
        link.href = canvas.toDataURL('image/png');
        link.click();
    };

    // Carregar sua imagem logo.png no cabeçalho do Canvas
    const imgLogo = new Image();
    imgLogo.src = 'logo.png';
    imgLogo.onload = function() {
        ctx.drawImage(imgLogo, 40, 32, 75, 75);
        ctx.fillStyle = '#000000';
        ctx.font = 'bold 28px Arial';
        ctx.fillText('ITINOX', 125, 72);
        ctx.font = 'italic 14px Arial';
        ctx.fillText('Detalhes de bom gosto', 125, 95);
        desenharRestante();
    };
    imgLogo.onerror = function() {
        ctx.fillStyle = '#000000';
        ctx.font = 'bold 32px Arial';
        ctx.fillText('ITINOX', 45, 78);
        ctx.font = 'italic 15px Arial';
        ctx.fillText('Detalhes de bom gosto', 45, 102);
        desenharRestante();
    };
}

// GERADOR DE PDF A4 (IMPRESSÃO NATIVA)
function imprimirTalao(p) {
    let linhasHtml = '';
    for (let i = 0; i < Math.max(15, p.itens.length); i++) {
        const it = p.itens[i];
        if (it) {
            linhasHtml += `<tr>
                <td style="text-align:center;">${it.quant}</td>
                <td style="text-align:center;">${it.unid}</td>
                <td style="text-align:center;">${it.cod}</td>
                <td>${it.desc}</td>
                <td style="text-align:right;">${formatarMoeda(it.preco)}</td>
                <td style="text-align:right; font-weight:bold;">${formatarMoeda(it.total)}</td>
            </tr>`;
        } else {
            linhasHtml += `<tr><td>&nbsp;</td><td></td><td></td><td></td><td></td><td></td></tr>`;
        }
    }

    const dataFormatada = p.data ? p.data.split('-').reverse().join('/') : '';

    const html = `
        <div style="border:2px solid #000; padding:12px; font-family:Arial, sans-serif; color:#000; background:#fff;">
            <table style="width:100%; border-collapse:collapse; border:none;">
                <tr>
                    <td style="border:none; width:45%; text-align:center;">
                        <img src="logo.png" style="max-width:75px; max-height:75px; display:block; margin:0 auto 4px;" onerror="this.style.display='none'">
                        <div style="font-size:26px; font-weight:900; letter-spacing:2px;">ITINOX</div>
                        <div style="font-size:13px; font-style:italic;">Detalhes de bom gosto</div>
                    </td>
                    <td style="border:none; border-left:2px solid #000; padding-left:10px; font-size:10px;">
                        <strong>CRIAÇÃO DE FERRAMENTAS PEQUENAS &amp; MÉDIAS</strong><br>
                        CONFECÇÃO DE ACESSÓRIOS &amp; PEÇAS CONVENCIONAIS / PERSONALIZADOS<br><br>
                        <strong>VENDEDOR:</strong> ${p.vendedor} &nbsp;|&nbsp; <strong>FORNECEDOR:</strong> ${p.fornecedor}
                    </td>
                </tr>
            </table>
            <div style="border:1.5px solid #000; padding:6px; margin-top:8px; display:flex; justify-content:space-between; font-size:14px;">
                <strong>PEDIDO Nº: ${p.numero}</strong>
                <strong>DATA: ${dataFormatada}</strong>
            </div>
            <div style="border:1.5px solid #000; padding:6px; margin-top:4px; font-size:11px; line-height:1.6;">
                <strong>CLIENTE:</strong> ${p.cliente}<br>
                <strong>END:</strong> ${p.end} &nbsp; <strong>Nº:</strong> ${p.num} &nbsp; <strong>BAIRRO:</strong> ${p.bairro}<br>
                <strong>MUNICÍPIO:</strong> ${p.mun} &nbsp; <strong>ESTADO:</strong> ${p.est} &nbsp; <strong>CEP:</strong> ${p.cep}<br>
                <strong>CNPJ/CPF:</strong> ${p.cnpj} &nbsp; <strong>INSCR. EST.:</strong> ${p.ie}<br>
                <strong>TEL/FAX:</strong> ${p.tel} &nbsp; <strong>E-MAIL:</strong> ${p.email}<br>
                <strong>CONTATO:</strong> ${p.contato} &nbsp; <strong>CONDIÇÕES:</strong> ${p.cond} &nbsp; <strong>TRANSPORTE:</strong> ${p.transp}
            </div>
            <table style="width:100%; border-collapse:collapse; margin-top:6px; font-size:11px;">
                <thead>
                    <tr style="background:#000; color:#fff;">
                        <th style="border:1px solid #000; padding:4px;">QUANT.</th>
                        <th style="border:1px solid #000; padding:4px;">UNID.</th>
                        <th style="border:1px solid #000; padding:4px;">CÓDIGO</th>
                        <th style="border:1px solid #000; padding:4px;">DESCRIÇÃO</th>
                        <th style="border:1px solid #000; padding:4px;">PREÇO UNIT.</th>
                        <th style="border:1px solid #000; padding:4px;">TOTAL</th>
                    </tr>
                </thead>
                <tbody>${linhasHtml}</tbody>
            </table>
            <div style="border:1.5px solid #000; padding:8px; margin-top:6px; display:flex; justify-content:space-between; align-items:center;">
                <div style="font-size:10px;">
                    As mercadorias viajam por conta e risco do(s) comprador(es)<br><br>
                    <strong style="border:1px solid #000; padding:3px 6px;">1ª VIA</strong> &nbsp; <strong>LOTE:</strong> ${p.lote}
                </div>
                <div style="text-align:right;">
                    <div style="font-size:14px; font-weight:bold;">TOTAL: ${formatarMoeda(p.totalGeral)}</div><br>
                    <div style="border-top:1px solid #000; padding-top:2px; font-size:10px; width:200px; text-align:center;">Assinatura do(s) Comprador(es)</div>
                </div>
            </div>
            <div style="background:#000; color:#fff; text-align:center; padding:6px; margin-top:6px; font-size:12px; font-weight:bold;">
                ITINOX – Detalhes de bom gosto &nbsp;|&nbsp; 11 94794-7432
            </div>
        </div>
    `;
    const area = document.getElementById('areaImpressao');
    area.innerHTML = html;
    area.classList.remove('hidden');
    document.title = `ITINOX_Pedido_${p.numero}_${p.cliente.replace(/[^a-zA-Z0-9]/g, '_')}`;
    window.print();
    area.classList.add('hidden');
    document.title = 'ITINOX - Talonário Digital';
}

function renderizarHistorico() {
    const termo = document.getElementById('buscaHistorico').value.toLowerCase();
    const lista = obterPedidos().filter(p => p.cliente.toLowerCase().includes(termo) || p.numero.toLowerCase().includes(termo));
    const div = document.getElementById('listaHistorico');
    if (lista.length === 0) {
        div.innerHTML = '<p style="font-size:13px; color:#666;">Nenhum pedido encontrado.</p>';
        return;
    }
    div.innerHTML = lista.map(p => `
        <div class="pedido-item">
            <div>
                <strong>${p.numero}</strong> - ${p.cliente}<br>
                <small>${p.data.split('-').reverse().join('/')} | Total: <strong>${formatarMoeda(p.totalGeral)}</strong> (${p.status})</small>
            </div>
            <div class="acoes-hist">
                <button type="button" class="btn btn-outline btn-sm" onclick='reimprimirImagem("${p.numero}")'>IMG</button>
                <button type="button" class="btn btn-black btn-sm" onclick='reimprimirPedido("${p.numero}")'>PDF</button>
            </div>
        </div>
    `).join('');
}

function reimprimirPedido(num) {
    const p = obterPedidos().find(item => item.numero === num);
    if (p) imprimirTalao(p);
}

function reimprimirImagem(num) {
    const p = obterPedidos().find(item => item.numero === num);
    if (p) gerarImagemTalao(p);
}

function exportarBackup() {
    const dados = {
        pedidos: obterPedidos(),
        sequencia: localStorage.getItem(SEQ_KEY) || '1',
        exportadoEm: new Date().toISOString()
    };
    const blob = new Blob([JSON.stringify(dados, null, 2)], { type: 'application/json' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `Backup_ITINOX_${new Date().toISOString().slice(0, 10)}.json`;
    a.click();
}

function importarBackup(event) {
    const file = event.target.files[0];
    if (!file) return;
    const reader = new FileReader();
    reader.onload = function(e) {
        try {
            const dados = JSON.parse(e.target.result);
            if (dados.pedidos) {
                salvarListaPedidos(dados.pedidos);
                if (dados.sequencia) localStorage.setItem(SEQ_KEY, dados.sequencia);
                alert('Backup restaurado com sucesso!');
                iniciarFormulario();
            }
        } catch (err) {
            alert('Arquivo de backup inválido.');
        }
    };
    reader.readAsText(file);
}

if ('serviceWorker' in navigator) {
    navigator.serviceWorker.register('sw.js').catch(() => {});
}

window.onload = iniciarFormulario;

