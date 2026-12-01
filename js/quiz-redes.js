/* Múltipla escolha — exercícios de Redes (camada de transporte e camada de rede).
   Montado a partir das respostas dos cartões de data-redes.js.

   Formato de cada questão:
     t  : rótulo do exercício (aparece no canto do cartão)
     q  : enunciado (HTML)
     ok : a alternativa certa
     no : as alternativas erradas (3)
     ex : explicação mostrada depois de responder (HTML)
   A ordem das alternativas é embaralhada na hora, então não use
   "todas as anteriores" / "nenhuma das anteriores". */
const QUIZ_REDES = {

/* ---------------- Kurose cap. 3 — camada de transporte ---------------- */
"redes-k3": [
{t:"R3", q:"Em uma conexão TCP entre A e B, os segmentos de A para B têm porta de origem <b>x</b> e porta de destino <b>y</b>. Quais são as portas dos segmentos de <b>B para A</b>?",
 ok:"Origem = y e destino = x",
 no:["Origem = x e destino = y","Origem = y e destino = y","Origem e destino novas, escolhidas pelo sistema de B"],
 ex:"As portas são simplesmente <b>invertidas</b>: quem era destino vira origem. B responde a partir da porta y para a porta x de A."},

{t:"R4", q:"Por que um desenvolvedor pode preferir rodar uma aplicação sobre <b>UDP</b> em vez de TCP?",
 ok:"Não há estabelecimento de conexão nem controle de congestionamento: menos atraso e mais controle sobre quando enviar",
 no:["O UDP garante entrega ordenada com menos sobrecarga que o TCP","O UDP retransmite segmentos perdidos mais rápido que o TCP","O UDP usa o mesmo cabeçalho do TCP, mas sem números de porta"],
 ex:"O UDP não tem <b>handshake</b>, não guarda <b>estado de conexão</b>, tem <b>cabeçalho de 8 bytes</b> (contra 20 do TCP) e não segura o envio por controle de fluxo/congestionamento. Ele <b>não</b> garante entrega nem ordem e <b>não</b> retransmite nada."},

{t:"R6", q:"Uma aplicação pode ter <b>transferência confiável</b> rodando sobre <b>UDP</b>?",
 ok:"Sim, implementando reconhecimentos, retransmissões, temporizadores e números de sequência na própria aplicação",
 no:["Não, confiabilidade só existe no TCP","Sim, basta ativar a soma de verificação do UDP","Sim, porque a camada de rede já garante a entrega"],
 ex:"A confiabilidade pode ser construída <b>na camada de aplicação</b>, com os mesmos mecanismos do rdt/TCP. Dá trabalho, mas é possível. A soma de verificação só <b>detecta</b> erro, e a camada de rede é de <b>melhor esforço</b>."},

{t:"R7", q:"O hospedeiro C tem um socket <b>UDP</b> na porta 6789. A e B enviam, cada um, um segmento UDP para C na porta 6789. O que acontece?",
 ok:"Os dois vão para o mesmo socket; o processo distingue pelo IP e pela porta de origem informados pelo sistema",
 no:["Vão para sockets diferentes, porque os IPs de origem são diferentes","Vão para o mesmo socket e o processo não tem como saber de quem veio cada um","O segundo segmento é descartado, pois a porta já está em uso"],
 ex:"No UDP a demultiplexação usa só o <b>destino</b> (IP e porta de destino), então ambos caem no <b>mesmo socket</b>. Junto com os dados, o SO entrega ao processo o <b>IP e a porta de origem</b> de cada segmento."},

{t:"R8", q:"Um servidor Web em C (porta 80) usa conexões <b>persistentes</b> e recebe pedidos de A e de B. Como ficam os sockets?",
 ok:"Cada conexão tem seu próprio socket, os dois com porta 80, diferenciados pela tupla de 4 valores (IPs e portas de origem e destino)",
 no:["Todos os pedidos passam pelo mesmo socket da porta 80","Cada conexão ganha um socket numa porta diferente de 80","Os sockets são diferenciados apenas pelo IP de destino"],
 ex:"No TCP o socket de conexão é identificado por <b>quatro valores</b>. Os dois têm porta de destino 80; o que muda é a <b>origem</b> (IP de A × IP de B). Há ainda o socket de boas-vindas, que só aceita conexões novas."},

{t:"R14", q:"A envia a B um arquivo grande por TCP, e B não tem dados para A. B envia reconhecimentos?",
 ok:"Sim, em segmentos só com o ACK, sem dados",
 no:["Não, porque não tem dados nos quais pegar carona","Só quando o buffer de recepção enche","Só depois que o arquivo inteiro chega"],
 ex:"Pegar carona (<i>piggyback</i>) é uma otimização, não uma regra. Sem dados para enviar, B manda <b>segmentos vazios com o ACK</b>. A afirmação do livro é <b>falsa</b>."},

{t:"R14", q:"Em uma conexão TCP, um segmento tem número de sequência <b>m</b>. Qual é o número de sequência do segmento seguinte?",
 ok:"m + o número de bytes de dados do segmento",
 no:["Necessariamente m + 1","m + 1 MSS, sempre","m + o tamanho do cabeçalho TCP"],
 ex:"O TCP numera <b>bytes</b>, não segmentos. Se o segmento leva 500 bytes, o próximo começa em m + 500."},

{t:"R14", q:"A envia a B um segmento com número de sequência <b>38</b> e <b>4 bytes</b> de dados. O número de reconhecimento <b>desse mesmo segmento</b> é necessariamente 42?",
 ok:"Não: o ACK que A envia fala dos dados que A espera receber de B",
 no:["Sim: 38 + 4 = 42","Sim, porque o ACK sempre é seq + 1 por byte enviado","Não: é necessariamente 39"],
 ex:"Cada sentido tem sua própria numeração. O campo de reconhecimento do segmento de A indica o <b>próximo byte que A espera de B</b>, sem relação com os números de sequência do próprio A. 42 seria o ACK que <b>B</b> mandaria."},

{t:"R15", q:"A envia a B dois segmentos seguidos, com números de sequência <b>90</b> e <b>110</b>. Quantos bytes tem o primeiro e, se ele se perder e o segundo chegar, qual ACK B envia?",
 ok:"20 bytes; ACK = 90",
 no:["20 bytes; ACK = 110","20 bytes; ACK = 130","90 bytes; ACK = 90"],
 ex:"110 − 90 = <b>20 bytes</b>. O reconhecimento do TCP é <b>cumulativo</b>: B ainda espera o byte 90, então reconhece com <b>ACK = 90</b>, mesmo tendo recebido o segmento 110."},

{t:"R16", q:"No exemplo do <b>Telnet</b> (A começou em 42, B em 79), depois do “C” o usuário digita “<b>R</b>”. Quais os números do <b>primeiro</b> segmento, de A para B?",
 ok:"Seq = 43, ACK = 80",
 no:["Seq = 42, ACK = 79","Seq = 44, ACK = 81","Seq = 43, ACK = 79"],
 ex:"Depois do “C”, o próximo byte de A é o <b>43</b> e A espera o byte <b>80</b> de B. Ao todo saem 3 segmentos: A→B (43, 80, “R”), o eco B→A (80, 44, “R”) e o ACK puro A→B (44, 81)."},

{t:"R17", q:"Duas conexões TCP dividem um enlace congestionado de <b>R bits/s</b>, ambas com um arquivo imenso, começando ao mesmo tempo. Que taxa o TCP tenta dar a cada uma?",
 ok:"R/2 para cada",
 no:["R para cada, alternando no tempo","R/4 para cada, para sobrar folga","A primeira a começar fica com R"],
 ex:"O controle de congestionamento do TCP (AIMD) busca <b>justiça</b>: conexões com o mesmo RTT convergem para dividir o gargalo igualmente, <b>R/2</b>."},

{t:"R18", q:"No TCP, quando o <b>temporizador expira</b>, o que acontece com <b>ssthresh</b>?",
 ok:"Vira metade da cwnd daquele momento, e cwnd volta a 1 MSS",
 no:["Vira metade do ssthresh anterior","Não muda; só cwnd volta a 1 MSS","Dobra, para acelerar a recuperação"],
 ex:"A afirmação “ssthresh cai para a metade do seu valor anterior” é <b>falsa</b>. A regra usa a <b>janela de congestionamento</b>: ssthresh = cwnd/2, e então cwnd = 1 MSS (partida lenta)."},

{t:"P5", q:"O receptor UDP calcula a soma de verificação e ela <b>coincide</b> com a do campo. Ele pode ter certeza absoluta de que não houve erro de bit?",
 ok:"Não: alguns erros não alteram a soma, como dois bits invertidos em sentidos opostos na mesma posição",
 no:["Sim: soma igual garante dados corretos","Sim, desde que o segmento tenha menos de 1.500 bytes","Não, porque o UDP nem calcula soma de verificação"],
 ex:"Se, em duas palavras de 16 bits, um bit vai de 0→1 numa e de 1→0 na <b>mesma posição</b> da outra, a soma continua igual e o erro passa despercebido. O checksum <b>detecta a maioria</b> dos erros, não todos."},

{t:"P14", q:"Um protocolo de transferência confiável usa <b>só NAKs</b>. Em qual situação ele é preferível a um protocolo com ACKs?",
 ok:"Quando há muitos dados e poucas perdas",
 no:["Quando o remetente envia dados com pouca frequência","Quando a taxa de perda é muito alta","Quando o canal pode perder os próprios NAKs"],
 ex:"Com tráfego contínuo, o “buraco” aparece logo (chega o pacote x + 1) e a perda é notada depressa. E como há <b>poucas perdas</b>, quase não há mensagens de controle. Com envios esparsos, a perda só seria notada quando chegasse o próximo pacote: <b>recuperação lenta</b>."},

{t:"P25", q:"Por que se diz que o UDP dá à aplicação mais controle sobre <b>quando</b> um segmento é enviado?",
 ok:"Porque o TCP pode atrasar o envio por controle de fluxo e de congestionamento, e o UDP envia imediatamente",
 no:["Porque o UDP tem prioridade nos roteadores","Porque o UDP espera o ACK antes de enviar o próximo","Porque o TCP só envia quando o buffer de envio enche"],
 ex:"O UDP não tem controle de fluxo nem de congestionamento: o que a aplicação entrega sai <b>na hora</b>, em <b>um segmento</b>. O TCP trata os dados como fluxo de bytes e pode segurar, juntar ou partir mensagens."},

{t:"P26", q:"Por TCP, com MSS = 536 bytes e campo de sequência de <b>4 bytes</b>, qual o maior arquivo L que pode ser enviado sem esgotar os números de sequência?",
 ok:"2³² bytes (cerca de 4,29 GB)",
 no:["2³² × 536 bytes","2³² / 536 bytes","2¹⁶ bytes (64 KB)"],
 ex:"O TCP numera <b>bytes</b>, e o campo tem 32 bits: 2³² = 4.294.967.296 números, um por byte. O MSS <b>não interfere</b> nesse limite (só no número de segmentos)."},

{t:"P27", q:"B já recebeu tudo até o byte <b>126</b>. A envia dois segmentos: seq <b>127</b> com 80 bytes e depois outro com 40 bytes. Qual o número de sequência do <b>segundo</b>?",
 ok:"207",
 no:["128","167","247"],
 ex:"127 + 80 = <b>207</b>. O segundo segmento começa no byte seguinte ao último do primeiro (127 a 206)."},

{t:"P27", q:"Mesma situação (seq 127 com 80 bytes; seq 207 com 40 bytes). Se o <b>segundo chega antes</b> do primeiro, qual o ACK do primeiro reconhecimento de B?",
 ok:"ACK = 127",
 no:["ACK = 207","ACK = 247","ACK = 128"],
 ex:"O ACK é <b>cumulativo</b>: B ainda não recebeu o byte 127, então continua pedindo por ele. Quando o primeiro chegar, B reconhece tudo com ACK = 247."},

{t:"P28", q:"Enlace de <b>100 Mbit/s</b>; a aplicação de A escreve a até <b>120 Mbit/s</b>, mas B lê o buffer a <b>50 Mbit/s</b>. Com controle de fluxo, qual a taxa média de A no longo prazo?",
 ok:"Cerca de 50 Mbit/s, a velocidade de leitura de B",
 no:["100 Mbit/s, o limite do enlace","120 Mbit/s, a taxa da aplicação","Zero: a conexão trava com rwnd = 0"],
 ex:"O buffer de B enche, B anuncia <b>rwnd = 0</b>, A para; B lê, anuncia rwnd &gt; 0, A volta. Nesse “para e segue”, A não passa em média da taxa com que B <b>esvazia</b> o buffer: <b>50 Mbit/s</b>."},

{t:"P40", q:"TCP Reno, janela por rodada: 1–6: 1, 2, 4, 8, 16, 32; 7–16: de 33 a 42; 17–22: de 24 a 29; 23–26: 1, 2, 4, 8. Em quais intervalos há <b>partida lenta</b>?",
 ok:"Rodadas 1 a 6 e 23 a 26",
 no:["Rodadas 6 a 16 e 17 a 22","Rodadas 1 a 16","Só nas rodadas 23 a 26"],
 ex:"Na partida lenta a janela <b>dobra</b> a cada rodada: 1, 2, 4, 8, 16, 32 e depois 1, 2, 4, 8. Onde ela cresce <b>1 por rodada</b> é prevenção de congestionamento."},

{t:"P40", q:"No mesmo gráfico do TCP Reno, como a perda foi detectada depois da rodada <b>16</b> (42 → 24) e depois da <b>22</b> (29 → 1)?",
 ok:"Rodada 16: três ACKs duplicados; rodada 22: estouro do temporizador",
 no:["Rodada 16: estouro do temporizador; rodada 22: três ACKs duplicados","As duas por três ACKs duplicados","As duas por estouro do temporizador"],
 ex:"Com <b>3 ACKs duplicados</b> o Reno corta a janela pela metade (+3): 42 → 24. Com <b>estouro do temporizador</b> a janela volta a <b>1</b>."},

{t:"P40", q:"No mesmo gráfico, qual é o <b>ssthresh</b> inicial e qual é na rodada <b>18</b>?",
 ok:"32 e 21",
 no:["32 e 24","64 e 21","42 e 21"],
 ex:"A partida lenta termina na rodada 6, em <b>32</b>: é o ssthresh inicial. Na perda da rodada 16 a janela era 42, então ssthresh = 42/2 = <b>21</b>."},

{t:"P40", q:"No mesmo gráfico (rodadas 1–6: 1, 2, 4, 8, 16, 32; rodada 7: 33), em que rodada é enviado o <b>70º segmento</b>?",
 ok:"Rodada 7",
 no:["Rodada 6","Rodada 8","Rodada 5"],
 ex:"Somando: rodadas 1–6 enviam 1 + 2 + 4 + 8 + 16 + 32 = 63 segmentos. A rodada 7 envia do 64º ao 96º, então o <b>70º</b> sai na <b>rodada 7</b>."}
],

/* ---------------- Kurose cap. 4 — camada de rede ---------------- */
"redes-k4": [
{t:"R3", q:"Qual a diferença entre <b>rotear</b> e <b>repassar</b>?",
 ok:"Repassar é a ação local de levar o pacote da entrada para a saída certa; rotear é o processo da rede que determina o caminho e monta as tabelas",
 no:["Rotear é a ação local do roteador; repassar é o cálculo do caminho na rede toda","São sinônimos: os dois termos descrevem a consulta à tabela","Repassar acontece nos sistemas finais; rotear, só nos roteadores"],
 ex:"<b>Repasse</b> (<i>forwarding</i>): local, rápido, consulta a tabela. <b>Roteamento</b>: global, feito pelos algoritmos de roteamento, que <b>preenchem</b> as tabelas usadas pelo repasse."},

{t:"R2", q:"Quais são as três funções mais importantes da camada de rede em uma rede de <b>circuitos virtuais</b>?",
 ok:"Repasse, roteamento e estabelecimento de conexão",
 no:["Repasse, roteamento e controle de congestionamento","Repasse, fragmentação e endereçamento","Roteamento, multiplexação e controle de fluxo"],
 ex:"Numa rede de datagramas são duas: <b>repasse</b> e <b>roteamento</b>. Com circuitos virtuais entra também o <b>estabelecimento da conexão</b> (<i>call setup</i>), pois cada roteador do caminho precisa criar estado."},

{t:"R8", q:"Qual tipo de elemento de comutação consegue transferir <b>vários pacotes em paralelo</b>?",
 ok:"Rede de interconexão (crossbar)",
 no:["Comutação por memória","Comutação por barramento","Nenhum: todos transferem um pacote por vez"],
 ex:"Na <b>crossbar</b>, 2N barramentos ligam N entradas a N saídas, e pacotes de entradas diferentes indo para <b>saídas diferentes</b> passam ao mesmo tempo. Memória e barramento compartilhado tratam um de cada vez."},

{t:"R9", q:"Como eliminar a <b>perda de pacotes nas portas de entrada</b> sem usar buffers infinitos?",
 ok:"Fazendo o elemento de comutação ser pelo menos n vezes mais rápido que a linha de entrada (n = número de portas)",
 no:["Aumentando a taxa dos enlaces de saída","Usando filas de saída maiores","Diminuindo o TTL dos pacotes"],
 ex:"A fila de entrada surge quando a comutação é lenta. Se ela for <b>n vezes</b> mais rápida, mesmo com pacotes chegando em todas as entradas ao mesmo tempo, todos passam antes que cheguem os próximos."},

{t:"R10", q:"Aumentar a velocidade do elemento de comutação impede a <b>perda nas portas de saída</b>?",
 ok:"Não: os pacotes só chegam mais depressa à saída; o gargalo é a taxa do enlace de saída",
 no:["Sim: a fila de saída deixa de existir","Sim, desde que seja n vezes mais rápido","Não, porque a perda de saída é causada pelo bloqueio HOL"],
 ex:"Se várias entradas mandam para a mesma saída mais rápido do que o <b>enlace de saída</b> transmite, a fila cresce e estoura. Acelerar a comutação piora isso. (O HOL é problema das portas de <b>entrada</b>.)"},

{t:"R11", q:"O que é o <b>bloqueio HOL</b> e onde ele ocorre?",
 ok:"O pacote da frente da fila espera pela sua saída ocupada e trava os de trás; ocorre nas portas de entrada",
 no:["O pacote da frente é descartado por TTL; ocorre nas portas de saída","É a fila que se forma no enlace de saída; ocorre nas portas de saída","É a espera pelo cálculo da rota; ocorre no processador de roteamento"],
 ex:"<i>Head-of-line blocking</i>: os pacotes de trás poderiam ir para saídas livres, mas estão presos atrás do primeiro. Acontece nas <b>filas de entrada</b>."},

{t:"R12", q:"Roteadores têm endereços IP? Quantos?",
 ok:"Sim, um para cada interface",
 no:["Sim, exatamente um por roteador","Não, roteadores só têm endereços MAC","Só os roteadores de borda têm IP"],
 ex:"O IP pertence à <b>interface</b>, não ao equipamento. Um roteador com 3 interfaces tem 3 endereços IP, um em cada sub-rede a que se liga."},

{t:"R13", q:"Qual é o equivalente binário de <b>223.1.3.27</b>?",
 ok:"11011111 00000001 00000011 00011011",
 no:["11011111 00000001 00000011 00011101","11101111 00000001 00000011 00011011","11011111 10000000 11000000 11011000"],
 ex:"223 = 128+64+16+8+4+2+1 = <b>11011111</b>; 1 = 00000001; 3 = 00000011; 27 = 16+8+2+1 = <b>00011011</b>."},

{t:"R16", q:"Blocos de <b>40 bytes</b> de aplicação vão, cada um, em um segmento TCP dentro de um datagrama IP (sem opções). Qual a proporção de sobrecarga?",
 ok:"50% de sobrecarga e 50% de dados",
 no:["33% de sobrecarga e 67% de dados","20% de sobrecarga e 80% de dados","67% de sobrecarga e 33% de dados"],
 ex:"Cabeçalhos: TCP 20 + IP 20 = <b>40 bytes</b>. Datagrama = 40 de dados + 40 de cabeçalho = 80 → <b>metade</b> é sobrecarga."},

{t:"R17", q:"Como a camada de rede do destino sabe que deve entregar a carga do datagrama ao <b>TCP</b> e não ao UDP?",
 ok:"Pelo campo protocolo do cabeçalho IP (6 = TCP, 17 = UDP)",
 no:["Pelo número da porta de destino","Pelo campo tipo de serviço (ToS)","Pelo tamanho do datagrama"],
 ex:"O campo <b>protocolo</b> liga a rede ao transporte, assim como a porta liga o transporte à aplicação. A porta fica dentro do segmento, que o IP nem examina."},

{t:"R23", q:"Todo sistema autônomo precisa usar o <b>mesmo algoritmo de roteamento intra-AS</b>?",
 ok:"Não: cada AS escolhe o seu; o que precisa ser comum é o protocolo entre ASes, o BGP",
 no:["Sim, senão os ASes não conseguem trocar rotas","Sim, todos devem usar OSPF","Não, e também não é preciso nenhum protocolo comum entre ASes"],
 ex:"Cada AS é administrado de forma <b>autônoma</b> (RIP, OSPF, IS-IS…). Os roteadores de borda falam o intra-AS do seu AS <b>e</b> o <b>BGP</b>, que troca informações de alcance entre ASes."},

{t:"P4", q:"Numa rede de <b>datagramas</b>, dá para fazer o tráfego H1→H3 sair por uma interface e o H2→H3 por outra, no mesmo roteador?",
 ok:"Não: a tabela de repasse olha só o endereço de destino, e os dois vão para H3",
 no:["Sim, criando uma entrada para cada origem","Sim, usando a porta de origem do TCP","Sim, basta usar o prefixo mais longo"],
 ex:"Na rede de datagramas o repasse depende <b>só do destino</b>. Com <b>circuitos virtuais</b> isso fica possível, porque a tabela usa interface de entrada + número do CV."},

{t:"P10", q:"Tabela por prefixo mais longo: 11100000 00 → 0; 11100000 01000000 → 1; 1110000 → 2; 11100001 1 → 3; senão → 3. Para qual interface vai <b>11100001 01000000 11000011 00111100</b>?",
 ok:"Interface 2",
 no:["Interface 1","Interface 3","Interface 0"],
 ex:"Casa com <b>1110000</b> (7 bits). Não casa com 11100001 <b>1</b>, porque o 9º bit é 0. Nem com os prefixos que começam com 11100000. O mais longo que casa é o da <b>interface 2</b>."},

{t:"P11", q:"Endereços de <b>8 bits</b>, prefixo mais longo: 00 → 0; 010 → 1; 011 → 2; 10 → 2; 11 → 3. Quantos endereços vão para a <b>interface 2</b>?",
 ok:"96 (de 96 a 191)",
 no:["64 (de 128 a 191)","32 (de 96 a 127)","128 (de 64 a 191)"],
 ex:"Interface 2 recebe <b>011xxxxx</b> (96–127, 32 endereços) e <b>10xxxxxx</b> (128–191, 64 endereços): 32 + 64 = <b>96</b>."},

{t:"P13", q:"No bloco <b>223.1.17.0/24</b>, uma sub-rede precisa de até <b>90 interfaces</b>. Qual o menor prefixo que atende?",
 ok:"/25 (126 endereços úteis)",
 no:["/26 (62 endereços úteis)","/24 (254 endereços úteis)","/27 (30 endereços úteis)"],
 ex:"90 interfaces precisam de <b>7 bits</b> de estação (2⁷ − 2 = 126). 32 − 7 = <b>/25</b>, por exemplo 223.1.17.0/25. Com /26 só cabem 62."},

{t:"P19", q:"Um datagrama de <b>2.400 bytes</b> (ID 422) passa por um enlace com <b>MTU = 700</b>. Quantos fragmentos e qual o offset do último?",
 ok:"4 fragmentos; offset do último = 255",
 no:["4 fragmentos; offset do último = 2040","3 fragmentos; offset do último = 170","4 fragmentos; offset do último = 210"],
 ex:"Dados: 2400 − 20 = 2380. Cada fragmento leva 700 − 20 = <b>680</b> bytes (múltiplo de 8). 2380/680 = 3,5 → <b>4</b>. O offset conta em unidades de <b>8 bytes</b>: 0, 85, 170, <b>255</b> (2040/8). O último leva 340 bytes de dados e MF = 0."},

{t:"P20", q:"Datagramas de até <b>1.500 bytes</b> com cabeçalho IP de 20 bytes. Quantos datagramas para um MP3 de <b>5.000.000 bytes</b>, contando só o IP?",
 ok:"3.379",
 no:["3.334","3.425","3.378"],
 ex:"Cada datagrama leva 1500 − 20 = <b>1480</b> bytes do arquivo. 5.000.000/1480 = 3378,4 → <b>3.379</b>. (Se contar também 20 bytes de TCP, fica 1460 por datagrama e 3.425.)"},

{t:"P23", q:"Arnold e Bernard estão <b>ambos atrás de NAT</b>. Como Arnold pode receber o arquivo sem configurar os NATs?",
 ok:"Usando um intermediário (relay) com IP público, ao qual os dois se conectam",
 no:["Arnold envia o SYN direto para o IP privado de Bernard","Basta Bernard iniciar a conexão para Arnold","Não há solução: P2P não funciona com NAT"],
 ex:"O NAT descarta o SYN que chega de fora sem entrada na tabela. Inverter a conexão só resolve se <b>um</b> lado estiver atrás de NAT. Com os dois, usa-se um <b>relay</b> (como o Skype) ou, quando o NAT permite, <i>hole punching</i>."},

{t:"P34", q:"Três roteadores (w, y, z) usam vetor de distâncias com <b>reversão envenenada</b>. O custo x–y sobe de 4 para 60. Há contagem até o infinito?",
 ok:"Sim: a reversão envenenada só evita loops entre dois nós, e este loop envolve três",
 no:["Não: a reversão envenenada sempre impede a contagem até o infinito","Não: com três nós o algoritmo converge em uma iteração","Sim, e ela nunca termina"],
 ex:"z tinha anunciado a y a distância 6 até x (só envenenou o anúncio para w). y não sabe que esse caminho passa por ele mesmo e o adota. As distâncias sobem +5 por volta até z preferir o enlace direto (50): cerca de <b>30 iterações</b>."}
],

/* ---------------- Lista de endereçamento IP ---------------- */
"redes-l1": [
{t:"Ex. 1", q:"A que <b>classes</b> pertencem os endereços <b>200.20.10.91</b>, <b>10.25.13.2</b> e <b>146.164.69.2</b>, nessa ordem?",
 ok:"C, A e B",
 no:["C, B e A","B, A e C","A, A e B"],
 ex:"Olhe o 1º octeto: <b>0–127 → A</b>, <b>128–191 → B</b>, <b>192–223 → C</b>. 200 → C; 10 → A; 146 → B."},

{t:"Ex. 2a", q:"Endereço <b>200.20.10.91</b> com máscara <b>255.255.255.224</b>. Qual a <b>sub-rede</b> e o identificador da <b>estação</b>?",
 ok:"Sub-rede 200.20.10.64; estação 27",
 no:["Sub-rede 200.20.10.0; estação 91","Sub-rede 200.20.10.96; estação 5","Sub-rede 200.20.10.64; estação 91"],
 ex:"224 = 11100000 → <b>/27</b>, blocos de 32. 91 = <b>010</b>|11011: 91 AND 224 = <b>64</b> → sub-rede .64 (faixa .64–.95). Estação = 91 − 64 = <b>27</b>."},

{t:"Ex. 2b", q:"Endereço <b>10.25.13.2</b> com máscara <b>255.255.0.0</b>. Quais são a rede (pela classe), a sub-rede e a estação?",
 ok:"Rede 10.0.0.0; sub-rede 10.25.0.0; estação 13.2",
 no:["Rede 10.25.0.0; sub-rede 10.25.13.0; estação 2","Rede 10.0.0.0; sub-rede 10.25.13.0; estação 2","Rede 10.25.0.0; sub-rede 10.0.0.0; estação 13.2"],
 ex:"Classe A → rede é só o 1º octeto: <b>10.0.0.0</b>. A máscara /16 usa o 2º octeto como <b>sub-rede</b> (25 → 10.25.0.0). Os 16 bits restantes são a <b>estação</b>: 13.2."},

{t:"Ex. 2c", q:"Endereço <b>146.164.69.2</b> com máscara <b>255.255.240.0</b>. Qual é a <b>sub-rede</b>?",
 ok:"146.164.64.0/20",
 no:["146.164.69.0/20","146.164.0.0/16","146.164.48.0/20"],
 ex:"240 = 11110000 no 3º octeto → <b>/20</b>, blocos de 16 no 3º octeto. 69 = <b>0100</b>|0101 → 69 AND 240 = <b>64</b>. Faixa: 146.164.64.0 a 146.164.79.255."},

{t:"Ex. 3", q:"A placa P2 deve ficar na rede <b>192.168.0.32 / 255.255.255.224</b>. Qual endereço é válido para ela?",
 ok:"192.168.0.40",
 no:["192.168.0.63","192.168.0.32","192.168.0.64"],
 ex:"/27 → blocos de 32: a rede .32 vai de <b>.32 a .63</b>. .32 é o endereço de <b>rede</b>, .63 o de <b>broadcast</b>, e .64 já é a próxima sub-rede. Valem .33 a .62."},

{t:"Ex. 4a", q:"A Rede A (início em <b>200.120.100.0</b>) tem sub-redes com <b>61</b>, <b>24</b> e <b>30</b> estações. Qual o comprimento do prefixo da Rede A, com o mínimo de bits de estação?",
 ok:"/25",
 no:["/24","/26","/23"],
 ex:"61 → 6 bits (bloco de 64); 24 → 5 bits (32); 30 → 5 bits (32, pois 2⁵ − 2 = 30). Total 64 + 32 + 32 = <b>128 = 2⁷</b> → 7 bits de estação → 32 − 7 = <b>/25</b>."},

{t:"Ex. 4b", q:"Na Rede A (200.120.100.0/25), a <b>Rede 2</b> tem 61 estações e é alocada primeiro. Qual configuração serve para a Estação X, que está nela?",
 ok:"200.120.100.10, máscara 255.255.255.192",
 no:["200.120.100.10, máscara 255.255.255.224","200.120.100.70, máscara 255.255.255.192","200.120.100.63, máscara 255.255.255.192"],
 ex:"61 estações → bloco de 64 → <b>/26</b> = 255.255.255.<b>192</b>. Alocada primeiro: 200.120.100.0/26, estações <b>.1 a .62</b>. .63 é o broadcast e .70 já está na sub-rede seguinte."},

{t:"Ex. 5", q:"Na faixa <b>200.63.127.64/26</b>, o setor de RH tem <b>10 estações</b>. Qual a máscara da sub-rede do RH?",
 ok:"255.255.255.240 (/28)",
 no:["255.255.255.248 (/29)","255.255.255.224 (/27)","255.255.255.192 (/26)"],
 ex:"10 estações precisam de <b>4 bits</b> (2⁴ − 2 = 14). Com 3 bits só cabem 6. 32 − 4 = <b>/28</b> = 255.255.255.240."},

{t:"Ex. 6", q:"A rede de uma empresa é <b>201.98.96.0/20</b>. Qual é o endereço de <b>broadcast</b>?",
 ok:"201.98.111.255",
 no:["201.98.96.255","201.98.255.255","201.111.255.255"],
 ex:"/20 = 16 bits dos dois primeiros octetos + 4 bits do 3º. 96 = 0110 <b>0000</b>; com os bits de estação em 1: 0110 <b>1111</b> = <b>111</b>, e o 4º octeto vira 255. Faixa: 201.98.96.0 a 201.98.111.255."}
],

/* ---------------- Lista de revisão — camada de rede ---------------- */
"redes-l2": [
{t:"Ex. 1", q:"Por que se diz que o IP atua como uma “<b>camada de cobertura</b>” da Internet?",
 ok:"Oferece um único serviço de melhor esforço para cima e roda sobre qualquer tecnologia de enlace, interconectando redes diferentes",
 no:["Porque garante entrega confiável a todas as aplicações","Porque cifra os pacotes, cobrindo o conteúdo","Porque substitui as camadas de enlace e física"],
 ex:"O IP é o <b>ponto comum</b>: aplicações e transportes novos só precisam falar IP, e qualquer enlace (Ethernet, Wi-Fi, PPP…) só precisa carregar datagramas IP. É de <b>melhor esforço</b>, não confiável."},

{t:"Ex. 2", q:"Na padronização original do IP, como a <b>unicidade</b> dos endereços era garantida?",
 ok:"Uma autoridade central concedia números de rede únicos, e cada organização atribuía identificadores de estação únicos dentro da sua rede",
 no:["Cada estação escolhia um endereço aleatório e checava colisões","O endereço era derivado do endereço MAC da placa","Os roteadores atribuíam endereços dinamicamente por DHCP"],
 ex:"Endereços de 32 bits em dois níveis (<b>rede + estação</b>), em classes A, B, C. Rede única (dada pela IANA/registros) + estação única na rede = <b>endereço único</b>."},

{t:"Ex. 4", q:"Qual a principal mudança introduzida pelo <b>CIDR</b>?",
 ok:"Fim das classes: a parte de rede tem comprimento qualquer, indicado por prefixo a.b.c.d/x, permitindo agregação de rotas",
 no:["Aumentou os endereços de 32 para 128 bits","Criou a classe D para multicast","Passou a atribuir endereços automaticamente às estações"],
 ex:"Com o CIDR os blocos têm o <b>tamanho necessário</b> (menos desperdício) e prefixos contíguos podem ser <b>agregados</b> (tabelas menores). O repasse usa o <b>prefixo mais longo</b>. 128 bits é o IPv6."},

{t:"Ex. 7", q:"O que faz a opção IP <b>Record Route</b>?",
 ok:"Cada roteador do caminho acrescenta seu endereço IP ao cabeçalho, registrando o caminho percorrido",
 no:["A origem lista os roteadores pelos quais o pacote deve passar","Cada roteador registra a hora em que tratou o pacote","O destino devolve o caminho em uma mensagem ICMP"],
 ex:"Record Route <b>grava</b> o caminho (cabem uns 9 endereços nos 40 bytes de opções). Quem <b>impõe</b> o caminho é o <b>Source Routing</b> (strict ou loose); quem registra a hora é o <b>Timestamp</b>."},

{t:"Ex. 8", q:"Qual destes é um <b>problema da fragmentação</b> IP?",
 ok:"A perda de um único fragmento obriga a retransmitir o pacote inteiro",
 no:["Os roteadores remontam os fragmentos a cada salto, atrasando o caminho","Os fragmentos não levam cabeçalho IP, então não podem ser roteados","A fragmentação muda o endereço de destino do pacote"],
 ex:"Além disso: overhead de um <b>cabeçalho completo por fragmento</b>, memória e temporizadores para remontar, e remontagem <b>só no destino</b> (não nos roteadores)."},

{t:"Ex. 8", q:"Como o TCP costuma <b>evitar</b> a fragmentação IP?",
 ok:"Pela descoberta da MTU do caminho: envia com DF = 1 e ajusta o tamanho conforme os avisos ICMP",
 no:["Enviando segmentos de no máximo 64 bytes","Ligando o bit MF em todos os segmentos","Pedindo aos roteadores que aumentem a MTU"],
 ex:"Com <b>DF = 1</b> (não fragmentar), um roteador que não consegue repassar responde com ICMP “fragmentação necessária”. O TCP reduz o tamanho até passar: <b>Path MTU Discovery</b>."},

{t:"Ex. 9", q:"Qual mensagem <b>ICMP</b> o <b>traceroute</b> usa para descobrir cada roteador do caminho?",
 ok:"Time exceeded (TTL esgotado)",
 no:["Echo request / reply","Redirect","Parameter problem"],
 ex:"O traceroute envia pacotes com TTL = 1, 2, 3… Cada roteador que zera o TTL descarta o pacote e devolve <b>Time exceeded</b>, revelando seu endereço. Echo é o <b>ping</b>."},

{t:"Ex. 9", q:"O ICMP torna o IP confiável?",
 ok:"Não: ele apenas informa erros e dados de controle à origem",
 no:["Sim: retransmite os datagramas perdidos","Sim: confirma cada datagrama entregue","Não, porque o ICMP roda sobre o TCP"],
 ex:"O ICMP viaja dentro de datagramas IP (protocolo = 1) e só <b>avisa</b> a origem: destino inalcançável, TTL esgotado, redirect etc. Recuperar perdas continua sendo papel do transporte ou da aplicação."},

{t:"Ex. 10", q:"Como o <b>RIP</b> limita a <b>contagem até o infinito</b>?",
 ok:"Definindo infinito = 16 saltos",
 no:["Definindo infinito = 255 saltos","Usando estado do enlace, como o OSPF","Proibindo enlaces com custo maior que 1"],
 ex:"Com infinito = <b>16</b>, a contagem para cedo (diâmetro máximo de 15 saltos). O RIP também usa <b>split horizon</b> com <i>poisonous reverse</i> e <b>triggered updates</b>."},

{t:"Ex. 10", q:"O que é <b>split horizon com poisonous reverse</b>?",
 ok:"Anunciar com custo infinito, ao vizinho, as rotas que usam esse vizinho como próximo salto",
 no:["Não anunciar nenhuma rota até a rede convergir","Dividir a rede em áreas para reduzir as tabelas","Mandar a atualização imediatamente quando uma rota muda"],
 ex:"Se x chega a um destino <b>via</b> y, x diz a y que sua distância é <b>∞</b>, para y não tentar voltar por x. Mandar a atualização na hora é o <b>triggered update</b>."},

{t:"Ex. 11", q:"Rede A–B = 2, B–C = 2, A–D = 3, B–E = 1, D–E = 1, C–E = 3. Na tabela final de <b>A</b>, qual é a rota para <b>E</b>?",
 ok:"Via B, custo 3",
 no:["Via D, custo 4","Direto, custo 1","Via B, custo 4"],
 ex:"A não tem enlace com E. Por B: 2 + 1 = <b>3</b>. Por D: 3 + 1 = 4. Fica o menor: <b>via B, 3</b>."},

{t:"Ex. 11", q:"Na mesma rede (A–B = 2, B–C = 2, A–D = 3, B–E = 1, D–E = 1, C–E = 3), qual é a rota de <b>D</b> para <b>C</b>?",
 ok:"Via E, custo 4",
 no:["Via A, custo 7","Via E, custo 3","Direto, custo 2"],
 ex:"D–E = 1 e E–C = 3 → <b>4</b> via E. Por A seria 3 + 2 + 2 = 7. D não tem enlace com C."},

{t:"Ex. 12", q:"O que acontece se os <b>temporizadores</b> das entradas da tabela de roteamento forem <b>curtos demais</b>?",
 ok:"Rotas expiram sem ter falhado, só por uma ou duas atualizações perdidas, e ficam sumindo e voltando",
 no:["Falhas reais demoram a ser notadas e os pacotes seguem por rotas mortas","A contagem até o infinito passa a ser infinita","Os roteadores param de enviar atualizações"],
 ex:"Curto demais → <i>flapping</i> e destinos inalcançáveis sem motivo. <b>Longo demais</b> é que deixa a falha real demorar a ser notada. No RIP: atualização a cada 30 s, expiração em <b>180 s</b> (6 atualizações)."},

{t:"Ex. 13", q:"Por que o <b>RIP v1</b> evita métricas com infinito maior que 16?",
 ok:"Quanto maior o infinito, mais rodadas até a contagem terminar, e mais tempo com loops e rotas erradas",
 no:["Porque o campo de métrica tem só 4 bits","Porque o OSPF já usa os valores acima de 16","Porque métricas maiores exigiriam cifrar as mensagens"],
 ex:"Na contagem até o infinito a métrica sobe aos poucos até chegar ao “infinito”. Com 16, termina rápido. O preço é limitar a rede a <b>15 saltos</b>; redes maiores usam estado do enlace (OSPF)."}
]
};
