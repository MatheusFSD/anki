/* Figuras dos exercícios.
   O mesmo desenho aparece no cartão, na página de perguntas e respostas e na múltipla escolha.

   Chave: id da aula + "|" + rótulo do exercício. O "a/b" e o parêntese são ignorados:
   "P4 (a, b)" e "P4 (c, d)" usam a figura "redes-k4|P4".
   As imagens ficam em img/. Para acrescentar uma figura, copie a imagem para img/ e
   acrescente uma linha aqui; nenhum texto de cartão precisa mudar (e o progresso é mantido). */
const FIGURAS = {
  "redes-k3|P40":   { src:"img/k3-p40.png", w:900, h:557,
    alt:"Gráfico do tamanho da janela de congestionamento do TCP, em segmentos, por rodada de transmissão",
    leg:"Figura 3.58 do Kurose: tamanho da janela TCP em relação ao tempo" },
  "redes-k4|P4":    { src:"img/k4-p4.png", w:900, h:378,
    alt:"Rede com os hospedeiros H1, H2 e H3 e os roteadores A, B, C e D, com os números das interfaces",
    leg:"Rede do problema P4, com os números das interfaces" },
  "redes-k4|P17":   { src:"img/k4-p17.png", w:760, h:821,
    alt:"Três roteadores, R1, R2 e R3, interconectando seis sub-redes, com os endereços IP das interfaces",
    leg:"Figura 4.17 do Kurose: três roteadores interconectando seis sub-redes" },
  "redes-k4|P28":   { src:"img/k4-p28.png", w:735, h:435,
    alt:"Rede com os roteadores u, v, x, y e z e os custos dos enlaces",
    leg:"Rede do problema P28, com os custos dos enlaces" },
  "redes-k4|P30":   { src:"img/k4-p30.png", w:560, h:350,
    alt:"Fragmento de rede com os roteadores x, w e y, ligados por enlaces de custo 2, 2 e 5",
    leg:"Fragmento de rede do problema P30" },
  "redes-k4|P34":   { src:"img/k4-p34.svg", w:520, h:330,
    alt:"Rede com os roteadores x, y, z e w e os custos dos enlaces",
    leg:"Rede do problema P34 (a Figura 4.31 com o roteador w acrescentado)" },
  "redes-l1|Ex. 4": { src:"img/l1-ex4.png", w:900, h:607,
    alt:"A Rede A, que contém as sub-redes Rede 1, Rede 2 e Rede 3 ligadas a um roteador que sai para a Internet; a Estação X está na Rede 2",
    leg:"Figura do exercício 4: a Rede A e suas sub-redes" },
  "redes-l2|Ex. 11": { src:"img/l2-ex11.png", w:800, h:404,
    alt:"Rede com os nós A, B, C, D e E e os custos dos enlaces",
    leg:"Rede do exercício 11, com os custos dos enlaces" },
  "gpms-a14|GC · Questão 4": { src:"img/gpms14-git.png", w:900, h:226,
    alt:"Grafo de commits de um repositório git, com os commits A a J, as tags 1.0, 2.0, 1.1, 1.2 e 1.3 e os ramos main e 1.x",
    leg:"Repositório git do slide: tags em cinza, ramos em azul" }
};

function figKey(aulaId, t){
  const base = String(t || "").replace(/\s*\(.*$/, "").replace(/(\d)[a-z]$/, "$1").trim();
  return aulaId + "|" + base;
}

// devolve o HTML da figura do exercício, ou "" se ele não tem figura
function figHTML(aulaId, t){
  const f = FIGURAS[figKey(aulaId, t)];
  if (!f) return "";
  return `<figure class="fig"><a href="${f.src}" target="_blank" rel="noopener" title="Abrir a figura em tamanho maior">`
       + `<img src="${f.src}" width="${f.w}" height="${f.h}" alt="${f.alt}" loading="lazy"></a>`
       + `<figcaption>${f.leg}</figcaption></figure>`;
}
