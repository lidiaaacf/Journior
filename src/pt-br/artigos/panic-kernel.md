---
layout: article.njk
tags: article
lang: pt-br
translationUrl: /en/articles/panic-kernel/
title: 'Panic! at the Kernel: Grandes Expectativas, Pouca Estabilidade'
summary: 'Uma tentativa de dar um pouco mais de fôlego ao meu velho laptop acabou se transformando em uma sequência de travamentos inesperados, kernel panics e uma investigação de hardware bastante decepcionante.'
category: Linux / Desempenho
status: Done
date: 2026-12-06
permalink: /pt-br/artigos/panic-kernel/index.html
---

> Uma tentativa de dar um pouco mais de fôlego ao meu velho laptop acabou se transformando em uma sequência de travamentos inesperados, kernel panics e uma investigação de hardware bastante decepcionante.

## 7. Grandes expectativas: O tão aguardado upgrade de RAM

Se você se lembra da minha investigação anterior, sabe que meu Lenovo IdeaPad estava sofrendo com seus 8 GiB de RAM instalada. Depois de vários experimentos, encontrei indícios de que a pressão de memória estava se tornando um gargalo significativo sempre que tentava executar aplicações mais exigentes junto ao meu ambiente habitual de multitarefa.

A solução parecia relativamente simples: substituir o módulo SODIMM removível de 4 GiB por um módulo de 8 GiB. Isso elevaria a memória RAM física do meu laptop para 12 GiB, mantendo os 4 GiB de memória originalmente soldados à placa-mãe.

Depois de consultar a documentação da Lenovo, descobri que essa configuração era oficialmente suportada.

Comprei um **Crucial Basics CB8GS3200**, um módulo SODIMM DDR4-3200 de 8 GB.

No papel, tudo parecia certo:

| Especificação | Novo módulo de memória |
| --- | --- |
| Fabricante | Crucial (Micron) |
| Modelo | CB8GS3200 |
| Capacidade | 8 GB |
| Tecnologia | DDR4 |
| Velocidade anunciada | 3200 MT/s |
| Formato | SODIMM |
| Tensão | 1,2 V |

A configuração documentada do laptop também oferecia suporte a 4 GB de memória soldados combinados com um módulo SODIMM de 8 GB. Em outras palavras, não estava tentando instalar uma configuração de memória não suportada.

Eu havia consultado a documentação, comprado um módulo com as especificações esperadas e finalmente estava pronto para dar um pouco mais de fôlego a essa vovozinha.

O que poderia dar errado?

Aparentemente, bastante coisa.

---

## 8. A primeira instalação: Bem-vindo ao Kernel Panic

Segui a documentação de manutenção de hardware da Lenovo durante todo o processo de instalação, tomando as precauções de segurança recomendadas e consultando documentação adicional sempre que encontrava algo sobre o qual tinha dúvidas.

Depois de substituir o SODIMM original de 4 GB pelo novo módulo de 8 GB, fechei o laptop e o liguei.

O primeiro bom sinal foi que o Fedora reconheceu corretamente a nova memória. Imediatamente, verifiquei a memória disponível utilizando:

```bash
free -h
```

O sistema reconheceu aproximadamente 12 GiB de memória instalada, dos quais cerca de 9,6 GiB foram identificados pelo Linux como utilizáveis.

Finalmente! Quatro gigabytes extras!

Estava empolgado para descobrir se o upgrade melhoraria os problemas de desempenho com os quais vinha lidando havia tanto tempo. Infelizmente, mal tive tempo de comemorar.

Depois de menos de dois minutos de uso, a tela começou a apresentar corrupção gráfica: pixels coloridos, artefatos visuais e, eventualmente, um travamento completo. Então veio o kernel panic.

A fotografia que consegui recuperar mostra as mensagens do panic distribuídas entre as duas telas. Algumas das mensagens visíveis incluem:

```text
stack-protector: Kernel stack is corrupted
```

Outra parte da saída do kernel panic apresentava uma referência a:

```text
intel_pstate_verify_cpu_policy
```

Não consegui investigar completamente o stack trace naquele momento, em parte porque as informações do panic estavam divididas entre a tela do laptop e o monitor externo.

Eu havia instalado a RAM com sucesso.

Eu havia iniciado o Fedora com sucesso.

E, de alguma forma, meu laptop já estava desmoronando.

Hora de investigar.

---

## 9. A segunda instalação: Será que fiz alguma coisa errada?

Minha primeira suspeita foi de que tivesse cometido algum erro durante a instalação.

Talvez o módulo não estivesse encaixado corretamente. Talvez eu tivesse deslocado alguma coisa ao abrir o laptop ou deixado de fixar algum componente adequadamente. Então, abri a máquina novamente.

Seguindo as mesmas precauções de segurança, inspecionei o slot de memória e os componentes ao redor. Não consegui identificar nada obviamente errado, mas decidi reinstalar o módulo mesmo assim.

Depois de fechar tudo, liguei o laptop novamente. Dessa vez, queria investigar os logs do sistema antes de tentar executar qualquer coisa mais exigente.

### Experimento 4: Procurando pistas no journalctl

Utilizei o `journalctl` para inspecionar os logs do sistema relacionados às falhas anteriores, concentrando-me nas mensagens registradas pouco antes de o sistema parar de funcionar.

Infelizmente, não tenho mais as capturas de tela originais do terminal nem o comando exato de filtragem que utilizei.

No entanto, lembro de ter encontrado algumas mensagens suspeitas:

- Problemas envolvendo o relógio local, que aparentemente recorria ao relógio global.
- Erros relacionados ao reconhecimento de um periférico externo conectado via HDMI.
- Mensagens indicando memória insuficiente para operações essenciais do sistema.

Os logs variavam ligeiramente entre as tentativas, mas o padrão geral era semelhante: diferentes partes do sistema pareciam apresentar problemas antes de a máquina deixar de responder.

Quero ter cuidado com essa interpretação. Essas mensagens não necessariamente indicam falhas independentes de hardware, tampouco comprovam que a pressão de memória tenha sido a causa direta de todos os erros.

Eram simplesmente os sintomas que eu conseguia observar em um sistema cada vez mais instável.

Inicialmente, tudo parecia relativamente normal.

Então abri o navegador. O sistema inteiro congelou.

Dessa vez, não vi a mesma tela de kernel panic. O laptop simplesmente reiniciou sozinho. Repeti o processo mais algumas vezes, e o comportamento permaneceu, de modo geral, consistente:

1. O Fedora inicializava normalmente.
2. O sistema reconhecia a configuração completa de 12 GiB.
3. Tudo parecia funcionar por um curto período.
4. A abertura de aplicações provocava travamentos ou reinicializações inesperadas.

Algo estava claramente errado, mas eu ainda não conseguia identificar exatamente o quê.

---

## 10. A terceira instalação: Será que apertei alguma coisa demais?

Nesse ponto, comecei a questionar se a própria instalação física poderia ser a responsável pelo problema.

Durante as tentativas anteriores, havia fechado completamente o laptop e apertado os parafusos após substituir a memória.

Na terceira tentativa, decidi deixar a tampa inferior menos apertada.

Meu raciocínio era que talvez tivesse aplicado pressão excessiva ao apertar os parafusos, potencialmente afetando algum componente ou conexão dentro da máquina. Não tenho evidências suficientes para afirmar que isso realmente estava acontecendo, mas queria investigar essa possibilidade.

Surpreendentemente, o resultado foi diferente.

Em vez de travar quase imediatamente, o laptop permaneceu funcionando por aproximadamente 30–40 minutos. Isso foi consideravelmente mais tempo do que nas tentativas anteriores.

Por um momento, pensei que finalmente havia encontrado o problema. Talvez alguma coisa estivesse sendo pressionada fisicamente contra a placa-mãe. Talvez alguma conexão estivesse instável. Talvez eu tivesse introduzido acidentalmente algum problema mecânico durante a instalação.

Infelizmente, meu otimismo não durou muito. Depois de aproximadamente 40 minutos, o sistema congelou novamente.

Reiniciei o laptop e inspecionei os logs. O mesmo padrão geral apareceu, com algumas variações nas mensagens individuais. Nesse ponto, decidi que continuar experimentando não valia o risco. Não queria transformar um upgrade relativamente simples de RAM em um reparo de placa-mãe.

Era hora de colocar a memória original de volta.

---

## 11. De volta à estaca zero: A RAM original está de volta

Removi o novo módulo da Crucial e reinstalei o SODIMM original de 4 GB. Dessa vez, fechei o laptop normalmente, apertei os parafusos cuidadosamente e liguei a máquina. Tudo funcionou.

Sem corrupção gráfica. Sem reinicializações inesperadas. Sem kernel panic.

Utilizei a máquina normalmente (e continuei utilizando-a por dias até agora, no momento em que estou escrevendo isto), e ela se comportou com a mesma confiabilidade de antes do upgrade. Mais importante ainda, a estabilidade permaneceu mesmo depois de fixar corretamente a tampa inferior.

Esse resultado enfraqueceu significativamente minha teoria anterior sobre pressão física excessiva durante a instalação. Se os parafusos ou a estrutura do laptop fossem, por si só, responsáveis pelo problema, eu esperaria que pelo menos algum sinal de instabilidade permanecesse após reinstalar a memória original.

Em vez disso, o sistema voltou a funcionar normalmente. O principal suspeito que restava era o novo módulo de memória ou alguma particularidade de sua interação com o subsistema de memória do laptop.

### Experimento 5: Comparando as duas configurações

Aqui está um resumo do que aconteceu:

| Configuração | RAM reconhecida | Comportamento observado |
| :--- | :--- | :--- |
| SODIMM original de 4 GB + 4 GB soldados | 8 GiB | Estável |
| Novo SODIMM de 8 GB + 4 GB soldados | 12 GiB | Travamentos e falhas recorrentes |
| SODIMM original de 4 GB + 4 GB soldados (novamente) | 8 GiB | Estável |

O detalhe importante é que o novo módulo foi reconhecido corretamente em todas as tentativas. O problema não era o Fedora deixar de detectar a memória nem o laptop ser incapaz de inicializar com 12 GiB instalados.

O problema era que o sistema se tornava instável durante o uso normal. E essa é uma distinção importante. **O fato de um módulo de memória ser reconhecido não significa necessariamente que ele esteja funcionando de maneira confiável.**

---

## 12. Compatibilidade nem sempre significa funcionamento

Uma pergunta ainda permanecia: a nova memória estava realmente defeituosa?

Infelizmente, não consegui responder a isso de maneira conclusiva. O Crucial CB8GS3200 correspondia às especificações esperadas, e a documentação da Lenovo oferecia suporte à configuração de 4 GB soldados + 8 GB SODIMM. Portanto, não se tratava de um erro óbvio de compatibilidade.

No entanto, existem várias explicações possíveis para o que aconteceu:

**1. Um módulo de memória defeituoso**

O módulo poderia apresentar algum defeito físico ou problema elétrico que causasse instabilidade durante as operações de memória.

**2. Um problema envolvendo a comunicação com a memória**

Mesmo que as especificações fossem compatíveis, poderia existir algum problema na interação entre o novo módulo, a controladora de memória integrada e a memória já soldada à placa-mãe.

**3. Outro problema relacionado ao hardware ou firmware**

Embora o comportamento estivesse fortemente associado ao novo módulo, não consegui descartar completamente outras possíveis causas relacionadas ao hardware ou firmware.

Sem testes adicionais, escolher uma dessas explicações seria mera especulação.

### E quanto ao MemTest?

Eu gostaria de ter executado um diagnóstico de memória adequado, como o MemTest86, para investigar o módulo mais profundamente.

Infelizmente, por causa da minha rotina e de outros compromissos, não consegui dedicar tempo suficiente a um processo completo de testes.

Isso significa que nunca obtive um resultado definitivo que comprovasse se a memória possuía células defeituosas ou se a instabilidade tinha origem em outra parte do subsistema de memória.

Também perdi as capturas de tela do terminal que havia registrado durante a investigação, após uma tentativa malsucedida de organizar e limpar as imagens do meu celular.

Portanto, infelizmente, parte dos registros detalhados do journal e das saídas de diagnóstico se perdeu.

Não é exatamente o ideal para alguém que está escrevendo um artigo investigativo. Não foi muito Sherlock Holmes da Tecnologia da minha parte, eu sei.

### A decisão: Devolvendo o módulo

Considerando os travamentos recorrentes, o comportamento estável com a memória original e a falta de tempo para realizar testes adicionais, decidi solicitar um reembolso.

Com os preços da RAM do jeito que estão, manter um módulo potencialmente defeituoso só para ganhar mais um projeto de investigação de problemas não é algo que posso bancar. Às vezes, a solução mais sensata é admitir que um experimento chegou ao seu limite.

Curiosidade: enquanto escrevia este artigo, fui conferir o módulo que comprei na Amazon para obter os detalhes técnicos e, de repente:

O preço passou de R$459,99 para R$752,40. Em 13 dias.

Que época maravilhosa para estar vivo, pessoal.

![Anúncio de memória RAM na Amazon mostrando o aumento de preço de R$459,99 para R$752,40 em 13 dias, transmitindo a frustração com o aumento expressivo](/assets/imgs/panic-kernel-3.png)

---

## 13. Conclusão: Grandes expectativas, pouca estabilidade

Bem, não foi exatamente como eu havia planejado.

Comecei esse experimento esperando um upgrade de hardware relativamente simples, que daria ao meu laptop memória suficiente para lidar com cargas de trabalho mais exigentes.

Em vez disso, terminei com três tentativas de instalação, várias reinicializações inesperadas, corrupção gráfica e um kernel panic.

Ainda assim, o experimento não foi completamente em vão.

Algumas lições importantes ficaram:

- Uma configuração de hardware ser oficialmente suportada não garante que um módulo de memória específico funcionará corretamente.
- O reconhecimento de toda a capacidade de memória instalada não comprova que ela esteja funcionando de maneira estável.
- Os logs do sistema podem revelar pistas úteis, mas mensagens registradas antes de uma falha não são necessariamente sua causa raiz.
- Alterar uma variável por vez é importante ao investigar problemas de hardware.
- E, talvez mais importante, saber quando interromper um experimento pode evitar que um problema já caro se torne ainda pior.

As evidências mais fortes apontam para o novo módulo de memória ou para sua interação com o subsistema de memória do laptop, mas não consegui determinar a causa exata.

Por enquanto, voltei à minha configuração original de 8 GiB. Meus planos de chegar aos 12 GiB foram adiados, e meu laptop continua sendo a mesma vovozinha carente de memória que era antes.

Pelo menos ela está estável.

### E agora?

Infelizmente, cheguei a um ponto em que as opções mais econômicas e minha necessidade bastante real de uma máquina melhor parecem não coexistir mais.

Parece que eventualmente terei que comprar um laptop novo, embora essa esteja longe de ser a solução ideal. Aparentemente, o pior momento possível para comprar RAM é sempre amanhã.

Independentemente do que eu decidir fazer, há algumas coisas que vou levar comigo para minhas próximas investigações de hardware:

- Registrar todas as especificações do módulo.
- Verificar a configuração de memória após a instalação.
- Executar um diagnóstico de memória adequado antes de inicializar o ambiente gráfico habitual.
- Monitorar a estabilidade do sistema sob cargas de trabalho controladas.
- Comparar a pressão de memória, a atividade de swap e a capacidade de resposta das aplicações com a configuração original.

Também vou garantir que mantenha backups adequados das minhas capturas de tela de diagnóstico.

Porque, aparentemente, solucionar problemas de hardware não era suficiente. Eu também precisava solucionar problemas na minha estratégia de backup.

*Continua: e, espero, com expectativas ainda maiores e muito menos kernel panics.*