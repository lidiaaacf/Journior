---
layout: article.njk
tags: article
lang: pt-br
translationUrl: /en/articles/linux-memory/
title: 'Meu notebook está pedindo socorro: uma investigação da memória no Linux'
summary: 'Investigando consumo de memória, swap e os motivos da lentidão em um notebook com Fedora.'
category: Linux / Desempenho
status: Investigação em andamento
date: 2026-11-18
permalink: /pt-br/artigos/memoria-linux/index.html
---

> Investigando consumo de memória, swap e os motivos da lentidão em um notebook com Fedora.

### Conhecendo a paciente

Um pouco de contexto: tenho um Lenovo IdeaPad de três anos, com um processador razoável e uma quantidade um tanto quanto infeliz de memória RAM.

Durante os dois primeiros anos, tudo funcionava bem. Eu conseguia usar VS Code, navegador, Spotify e, ocasionalmente, Discord ao mesmo tempo. Também conseguia jogar alguns games sem que meu notebook parecesse estar se preparando para deixar este mundo. Então começaram os travamentos e os problemas de desempenho. Mais ou menos na mesma época, a Microsoft anunciou algumas mudanças relacionadas à privacidade bastante questionáveis (para dizer o mínimo), e eu fiz o que qualquer programadora frustrada poderia fazer: migrei para o Linux.

Para minha surpresa, inicialmente as coisas pioraram.

Comecei com o Linux Mint, mas minha experiência não foi particularmente tranquila. A princípio, imaginei que migrar para o Linux melhoraria automaticamente o desempenho. Com o tempo, percebi que distribuições Linux não são máquinas mágicas de economizar memória, e que ambientes gráficos, serviços em segundo plano e aplicativos também contribuem para o consumo de recursos.

Depois de algumas experiências, acabei escolhendo o Fedora com Xfce, um ambiente gráfico relativamente leve. Ele atendia melhor às minhas necessidades, mas meu notebook continuava sendo uma senhorinha com apenas 8 GiB de RAM, e nenhuma distribuição faz milagres… Ou faz?

E se algumas mudanças de configuração, um pouco de investigação e uma quantidade absurda de força de vontade fossem suficientes para prolongar a vida dessa máquina?

Foi isso que decidi descobrir.

### O hardware

| Componente | Especificação |
|:-----------|:--------------|
| Notebook | Lenovo IdeaPad 3 15ALC6 |
| Sistema operacional | Fedora 43 (Xfce) |
| Processador | AMD Ryzen 7 5700U |
| RAM instalada	| 8 GiB DDR4, 3200 MT/s |
| Configuração da RAM |	4 GiB soldados + 4 GiB SODIMM |
| Gráficos integrados |	AMD Radeon |
| RAM reconhecida pelo Linux | ~5,6 GiB |
| Swap | ~5,6 GiB ZRAM |

Meu plano original era montar um PC novo e transformar esse notebook em uma máquina experimental para meu homelab. Mas, depois de ver os preços atuais da memória RAM, decidi que minha querida senhorinha merecia mais uma chance.

Já comprei um módulo SODIMM de 8 GiB para substituir o atual de 4 GiB, elevando a memória instalada para 12 GiB. Infelizmente, minhas ambições de montar um homelab ainda terão que coexistir com meu orçamento por mais algum tempo.

Antes de instalar o novo módulo, queria entender o que realmente estava acontecendo.

### A missão

Tenho três objetivos:

Descobrir por que o Linux reconhece significativamente menos memória do que os 8 GiB fisicamente instalados.
Conseguir jogar pela Steam enquanto mantenho Discord e navegador abertos.
Executar pelo menos uma máquina virtual Linux junto com meu navegador ou IDE.

Ambicioso? Talvez. Mas me recuso a deixar um notebook determinar os limites dos meus sonhos!

---

## 1. O mistério do bootloader: será que fiz alguma besteira?

A primeira coisa suspeita que notei foi o bootloader. Sempre que iniciava meu notebook, o GRUB exibia várias versões diferentes do Fedora. Será que eu tinha instalado o Fedora múltiplas vezes sem perceber? Estaria desperdiçando recursos com sistemas operacionais que nem sequer utilizava?

Perguntei ao ChatGPT o que estava acontecendo e, aparentemente, a resposta era bem menos dramática. Aquelas entradas provavelmente representavam diferentes versões do kernel Linux, e não instalações separadas do Fedora.

O kernel é a parte do sistema operacional responsável por tarefas fundamentais, como escalonamento de processos, gerenciamento de memória e comunicação com o hardware, entre outras. O Fedora mantém versões anteriores do kernel para que o usuário possa inicializar uma versão anterior caso alguma atualização cause problemas.

Útil. Sensato. Muito elegante. Um pouco decepcionante para alguém que estava procurando um mistério e uma solução milagrosa que não me custasse mais do que meu salário.

Ainda assim, queria verificar.

### Experimento 1: Inspecionando os kernels instalados

Primeiro, verifiquei qual kernel estava em execução:

```bash
uname -r
```

Resultado:

```bash
7.3.4-100.fc43.x86_64
```

Depois, conferi quais pacotes de kernel estavam instalados:

```bash
rpm -q kernel-core
```

Resultado:

```bash
kernel-core-7.2.9-100.fc43.x86_64
kernel-core-7.3.3-100.fc43.x86_64
kernel-core-7.3.4-100.fc43.x86_64
```

Por fim, inspecionei as entradas do bootloader:

```bash
sudo grubby --info=ALL
```

A saída confirmou três entradas de kernels convencionais e uma entrada de recuperação (rescue), todas associadas à mesma instalação do Fedora. A entrada de recuperação oferece uma alternativa caso a inicialização normal apresente problemas.

### Conclusão

Nenhum exército de instalações do Fedora estava ocupando secretamente meu notebook. Apenas um kernel é executado por vez. As versões anteriores permanecem armazenadas no disco como alternativas de inicialização, mas não consomem RAM em segundo plano.

Lição aprendida: armazenamento em disco e memória RAM são recursos diferentes. Ter várias entradas no bootloader não significa ter vários sistemas operacionais em execução.

Valeu, próximo.

---

## 2. O mistério da memória RAM desaparecida

Meu notebook possui fisicamente 8 GiB de RAM, mas o Fedora reconhece apenas aproximadamente 5,6 GiB.

É uma diferença considerável, especialmente quando você já não tem muita memória disponível. Eu sabia que parte da memória poderia ser reservada pelo hardware e pelo próprio sistema, mas aquela diferença parecia grande demais (ou talvez eu só quisesse acreditar que conseguiria resolver isso, quem sabe, só talvez).

Meu Ryzen 7 5700U utiliza gráficos integrados Radeon, o que significa que a GPU compartilha a memória RAM do computador em vez de depender de uma memória VRAM física dedicada.

Será que a GPU era a responsável?

Experimento 2: Seguindo o rastro da memória

Comecei com:

```bash
free -h
```

Trecho relevante da saída:

```bash
               total    used    free    available
Mem:           5.6Gi   3.4Gi   184Mi       2.2Gi
Swap:          5.6Gi   1.0Gi
```

A coluna total confirmou que o Linux tinha aproximadamente 5,6 GiB de RAM utilizável.

Mas um detalhe importante chamou minha atenção: a diferença entre free e available.

O Linux utiliza a memória que está ociosa para tarefas como cache do sistema de arquivos. Portanto, ter pouca memória completamente livre não significa necessariamente que o sistema esteja ficando sem RAM.

A coluna available fornece uma estimativa mais útil de quanta memória pode ser disponibilizada para novos aplicativos sem depender significativamente de swap.

Nesse caso, aproximadamente 2,2 GiB estavam disponíveis.

Em seguida, inspecionei as mensagens de inicialização do kernel:

```bash
sudo dmesg | grep -Ei 'Memory:|reserved|amdgpu|VRAM'
```

Entre várias linhas, uma chamou minha atenção:

```bash
amdgpu ... VRAM: 2048M ... (2048M used)
```

Lá estava.

Minha GPU integrada possuía uma alocação de 2 GiB de VRAM.

Confirmei essa informação pela interface do driver AMDGPU:

```bash
cat /sys/class/drm/card*/device/mem_info_vram_total
```

Resultado:

```bash
2147483648
```

Esse número está expresso em bytes. Portanto, dividindo por 1024³, chegamos exatamente a 2 GiB.

Para onde foi a RAM?

Aqui está uma estimativa da distribuição da memória:

| Memória | Quantidade |
|:--------|:-----------|
| Memória fisicamente instalada | 8 GiB |
| Alocação de VRAM da GPU integrada | 2 GiB |
| Outras reservas e diferenças de contabilização | ~0,4 GiB |
| Memória utilizável reconhecida pelo Linux | ~5,6 GiB |

A diferença restante não foi completamente atribuída a reservas individuais do firmware e do kernel, mas a alocação da GPU explica a maior parte da discrepância.

Também verifiquei a configuração física da memória utilizando:

```bash
sudo dmidecode -t memory
```

O resultado confirmou dois dispositivos de memória de 4 GB: um módulo SODIMM removível e um componente de memória soldado à placa-mãe.

Então, não, eu não estava imaginando coisas. E não, o Fedora não tinha perdido alguns gigabytes atrás do sofá.

A maior parte dessa memória estava indisponível para o Linux porque havia sido alocada para os gráficos integrados.

![Infográfico mostrando a distribuição da memória: 8 GiB fisicamente instalados, 2 GiB destinados à GPU integrada AMD Radeon, 0,4 GiB utilizados por outras reservas e diferenças de contabilização, e 5,6 GiB reconhecidos como memória RAM utilizável](/assets/imgs/linux-mem-1.png)

Conclusão: A RAM desaparecida não era resultado de múltiplas instalações do Fedora nem de uma configuração obviamente quebrada.

Mas, enquanto inspecionava minhas estatísticas de memória, outra coisa chamou minha atenção: a swap.

---

## 3. O herói inesperado: ZRAM

Meu sistema já estava utilizando aproximadamente 1 GiB de swap, mesmo quando eu não estava fazendo nada particularmente exigente. Isso parecia suspeito demais.

Eu sabia que a swap permitia ao Linux mover páginas de memória para fora da RAM convencional, mas também sabia que o uso excessivo de swap poderia deixar um computador extremamente lento.

Será que a swap estava contribuindo para o problema?

Uma explicação rápida sobre swap

A RAM é onde os aplicativos armazenam os dados necessários enquanto estão em execução.

Quando o Linux precisa de mais espaço, ele pode mover páginas de memória menos utilizadas para a swap, permitindo que outras páginas ocupem a memória física. Se um aplicativo precisar novamente de uma dessas páginas, o sistema a recupera.

Tradicionalmente, a swap fica armazenada em um SSD ou HDD, que possui uma velocidade de acesso muito inferior à da RAM.

Mas o Fedora tem outro truque.

### Experimento 3: Identificando o dispositivo de swap

Executei:

```bash
swapon --show
```

Resultado:

```bash
NAME       TYPE      SIZE USED PRIO
/dev/zram0 partition 5.6G 997M  100
```

Minha swap não estava armazenada no disco. Ela estava utilizando ZRAM.

A ZRAM cria um dispositivo de blocos comprimidos na própria RAM, permitindo que o Linux armazene páginas de memória em formato compactado.

Em outras palavras, o sistema troca parte do processamento da CPU por um uso mais eficiente da memória disponível.

![Monitor do sistema Fedora mostrando a atividade de swap ZRAM junto com o uso de RAM e memória, com gráficos verdes e laranjas em uma interface escura](/assets/imgs/linux-mem-2.png)

Verifiquei quanto de memória física estava sendo consumida:

```bash
zramctl
```

Trecho relevante da saída:

```bash
ALGORITHM  DATA    COMPR   TOTAL
lzo-rle    959.6M  406M    419.3M
```

Isso significava que aproximadamente 960 MiB de dados não comprimidos estavam sendo armazenados utilizando apenas 419 MiB de memória física, incluindo o overhead.

A economia efetiva era:

```bash
959.6 MiB - 419.3 MiB = 540.3 MiB
```

Portanto, a ZRAM estava economizando aproximadamente 540 MiB de RAM.

Eu estava investigando-a como uma possível culpada, apenas para descobrir que ela estava fazendo o possível para manter toda a operação funcionando.

Minhas desculpas, ZRAM.

Mas o sistema estava realmente sofrendo?

Para investigar isso, consultei o Pressure Stall Information (PSI) do Linux:

```bash
cat /proc/pressure/memory
```

Resultado:

```bash
some avg10=0.00 avg60=0.00 avg300=0.00
full avg10=0.00 avg60=0.00 avg300=0.00
```

O PSI mede quanto tempo as tarefas ficam bloqueadas ou atrasadas devido à pressão sobre determinado recurso.

No caso da memória:

some mede o tempo em que pelo menos uma tarefa não ociosa está sofrendo bloqueios.
full mede o tempo em que todas as tarefas não ociosas estão bloqueadas simultaneamente.

As médias consideram janelas de aproximadamente 10, 60 e 300 segundos. Todos os valores zerados indicavam que não havia bloqueios de memória mensuráveis naquelas janelas recentes.

Aparentemente, estava tudo bem enquanto eu utilizava apenas um terminal e o navegador. Mas esse não era exatamente o tipo de carga de trabalho que queria executar nesse notebook.

Hora de piorar as coisas hehe (um dos de vários hobbies meus).

---

## 4. Testes de estresse: quanto sofrimento um notebook consegue suportar?

Decidi comparar um cenário de uso mais leve com combinações mais exigentes de aplicativos.

Para observar a atividade de swap, utilizei:

```bash
vmstat 1 15
```

Esse comando coleta estatísticas do sistema uma vez por segundo, durante 15 amostras. As colunas mais relevantes eram:

|Coluna | Significado |
|:------|:------------|
|swpd |	Quantidade de swap ocupada |
|si | Atividade de leitura da swap (swap-in) |
|so | Atividade de escrita na swap (swap-out) |
|us | Tempo de CPU gasto em modo de usuário |
|sy | Tempo de CPU gasto em modo de kernel |
|id	| Tempo em que a CPU permanece ociosa |

A primeira linha do vmstat representa médias acumuladas desde a inicialização do sistema. Por isso, desconsiderei essa linha ao comparar as amostras em tempo real.

### Teste A: Terminal + navegador

Meu ambiente habitual, relativamente leve.

Resultados:

- Aproximadamente 1 GiB de swap ocupado.
- Nenhuma atividade de entrada ou saída de swap durante os intervalos medidos.
- Cerca de 96–99% de tempo de CPU ociosa.
- Nenhuma pressão significativa de memória nas medições recentes.

Nada fora do comum. O Linux estava mantendo páginas inativas na ZRAM sem precisar movimentá-las constantemente.

### Teste B: Navegador + Discord + Steam + Slay the Spire 2 (apenas no menu)

Adicionei mais aplicativos e iniciei um jogo. Dessa vez, os resultados mudaram consideravelmente.

A ocupação da swap aumentou para aproximadamente 3 GiB em uma execução anterior e, em medições posteriores, chegou perto de sua capacidade total de 5,6 GiB.

Diferentemente do cenário inicial, começaram a aparecer repetidamente atividades de entrada e saída de swap.

Uma das amostras registrou:

```bash
si       so
137112   317176
```

Esses valores estão em KiB por segundo. Isso representa aproximadamente 134 MiB/s de entrada e 310 MiB/s de saída de swap.

De repente, o Linux estava realizando muito mais operações relacionadas ao gerenciamento de memória.

Ainda assim, queria evidências mais concretas de que essa atividade estava afetando o sistema, em vez de apenas parecer alarmante. Então aumentei a carga de trabalho.

### Teste C: Navegador + Discord + Steam + Chants of Sennaar (jogando) + Spotify

Nesse ponto, talvez eu estivesse tentando matar meu notebook.

Queria reproduzir meus hábitos reais de multitarefa, então iniciei um jogo mais exigente e mantive vários outros aplicativos em execução.

Foi isso que observei:

```bash
Mem:   5.6Gi total   5.3Gi used   335Mi available
Swap:  5.6Gi total   5.6Gi used     0B free
```

Minha swap ZRAM configurada estava completamente ocupada.

Em seguida, verifiquei o consumo de memória física:

```bash
DATA  COMPR  TOTAL
4.9G  2.1G   2.1G
```

A ZRAM ainda estava realizando a compressão de maneira eficiente, mas agora ocupava aproximadamente 2,1 GiB de memória física para armazenar cerca de 4,9 GiB de dados não comprimidos.

A compressão estava ajudando, mas não conseguia criar memória ilimitada.

O resultado mais revelador veio do PSI:

```bash
some avg10=7.49
full avg10=6.98
```

Esses resultados indicavam que, durante a janela de 10 segundos anterior à medição, o sistema havia experimentado bloqueios mensuráveis relacionados à memória.

O valor full de 6,98% corresponde a aproximadamente 0,7 segundo durante o qual todas as tarefas não ociosas ficaram bloqueadas simultaneamente.

Além disso, durante o mesmo experimento, o vmstat mostrou atividade contínua de swap e um uso muito elevado da CPU em modo de kernel, chegando ocasionalmente a aproximadamente 80%.

O processador estava gastando uma parcela considerável do seu tempo executando operações do kernel, em vez de código das aplicações.

As evidências não permitem determinar exatamente quais funções do kernel consumiram esse tempo, mas o gerenciamento de memória e as operações da ZRAM são fortes suspeitos, considerando a atividade simultânea de swap.

Esse padrão é compatível com uma pressão severa sobre a memória e uma possível situação de memory thrashing, quando o sistema passa a gastar uma quantidade excessiva de recursos movimentando páginas de memória em vez de executar as tarefas desejadas.

Acho que finalmente encontramos um suspeito relevante.

### Teste D: O que acontece depois de fechar o jogo?

Fechei o jogo mais exigente e verifiquei novamente os indicadores.

| Métrica | Durante o estresse | Após fechar |
|:--------|:-------------------|:------------|
| RAM disponível | 335 MiB | 1,8 GiB |
| Swap ocupada | 5,6 GiB | 2,4 GiB |
| Alocação física da ZRAM | 2,1 GiB	| ~838 MiB |
| PSI full avg10 | 6,98% | 0,00% |

A memória disponível se recuperou, a ocupação da swap diminuiu e os bloqueios recentes de memória deixaram de ser mensuráveis.

O sistema voltou a se comportar de maneira muito mais confortável depois que a carga de trabalho mais exigente foi encerrada.

### Teste D: O que acontece depois de fechar o jogo?

Fechei o jogo, que estava exigindo bastante do sistema, e verifiquei tudo novamente.

| Métrica | Durante o estresse | Após fechar |
| :--- | :--- | :--- |
| RAM disponível | 335 MiB | 1,8 GiB |
| Swap ocupado | 5,6 GiB | 2,4 GiB |
| Alocação física da ZRAM | 2,1 GiB | ~838 MiB |
| PSI `full avg10` | 6,98% | 0,00% |

A memória disponível se recuperou, o uso de swap diminuiu e os travamentos recentes causados pela pressão de memória deixaram de ser mensuráveis. Depois que a carga pesada terminou, o sistema voltou a se comportar de maneira muito mais confortável.

![Monitor do sistema Linux mostrando o estado da memória após fechar a aplicação pesada, com 1,8 GiB de RAM disponível, 2,4 GiB de swap ocupado e 838 MiB de alocação física da ZRAM; PSI full avg10 está em 0,00 por cento](/assets/imgs/linux-mem-3.png)

### O que os experimentos realmente comprovaram

Meus resultados apontam para um padrão consistente:

1. Sob cargas leves, a pressão sobre a memória permanece baixa.
2. A execução de aplicações mais exigentes aumenta o uso de swap e a atividade de troca de páginas.
3. Sob a carga mais pesada testada, a ZRAM atinge sua capacidade e o Linux começa a reportar travamentos mensuráveis causados pela pressão de memória.
4. Quando a carga de trabalho termina, a memória disponível e os indicadores de pressão se recuperam.

**As evidências apontam fortemente para a capacidade insuficiente de memória como um dos principais gargalos nas minhas tarefas mais pesadas.**

Isso não prova que a RAM seja responsável por todos os travamentos, bugs nos jogos ou problemas de desempenho que já enfrentei.

Mas agora tenho um problema mensurável, em vez de apenas mais uma suspeita vaga.

E, depois de tudo isso, considero um progresso.

---

## 5. Será que 12 GiB conseguem salvar esta vovó?

Agora vem a parte interessante.

Meu notebook atualmente possui 4 GiB de RAM soldados na placa-mãe e um módulo SODIMM removível de 4 GiB.

Comprei um módulo de 8 GiB para substituir o removível.

Supondo que a GPU e as demais reservas de memória permaneçam aproximadamente iguais:

| Configuração | RAM instalada | Estimativa de RAM utilizável pelo Linux |
| :--- | :--- | :--- |
| Atual | 8 GiB | ~5,6 GiB |
| Atualizada | 12 GiB | ~9,6 GiB |

Isso representaria aproximadamente **71% a mais de memória física utilizável**.

Não vai transformar a GPU Radeon integrada em uma placa de vídeo dedicada para jogos, mas deverá dar ao Linux muito mais espaço para manter as páginas de memória ativamente utilizadas pelas aplicações na RAM convencional.

Para meus dois principais objetivos, estou cautelosamente otimista.

Jogar com o Discord e um navegador abertos deverá se tornar mais viável, especialmente com jogos mais leves. Executar uma máquina virtual Linux junto com um navegador ou uma IDE também deverá ser possível. Uma VM com 2–3 GiB de memória alocada seria um ponto de partida razoável, dependendo do sistema operacional convidado e da carga de trabalho.

Cheguei a considerar reduzir a memória prealocada para a GPU ou migrar para uma distribuição ainda mais leve. Mas jogar é importante para mim, e alterar a alocação de memória gráfica poderia trazer suas próprias desvantagens.

Quanto às distribuições, o Fedora Xfce já é relativamente leve. Provavelmente conseguiria economizar um pouco de memória com um ambiente gráfico ainda mais minimalista, mas não esperaria que isso, por si só, resolvesse as limitações de capacidade demonstradas pelos testes.

Então, por enquanto, vou continuar com o Fedora, manter a ZRAM e esperar para descobrir o que mais quatro gigabytes podem fazer.

---

## 6. Conclusão: sem milagres, apenas medições

Infelizmente, ajustes de configuração e força de vontade não são capazes de fabricar RAM física.

Mas essa investigação valeu a pena.

Comecei desconfiando de uma instalação defeituosa do Fedora, apenas para descobrir como o Linux gerencia múltiplos kernels.

Depois investiguei a memória que parecia estar faltando e descobri o papel das reservas de memória da GPU integrada.

Passei a desconfiar da swap, mas acabei descobrindo que a ZRAM estava, na verdade, ajudando a economizar memória.

E, finalmente, comparando diferentes cargas de trabalho, encontrei evidências de um verdadeiro gargalo de memória.

Ainda há muita coisa que não entendo. Por que meu notebook conseguia lidar melhor com aplicações semelhantes alguns anos atrás? A diferença se deve inteiramente ao aumento dos requisitos dos softwares ou existem outros fatores envolvidos? Por que o firmware informa um limite máximo de 16 GB enquanto a configuração documentada do notebook especifica 12 GB? E será que uma configuração diferente de gerenciamento de memória poderia melhorar a responsividade sem introduzir novos problemas?

Essas são perguntas para uma próxima investigação.

Por enquanto, minha maior lição é que **o uso de recursos, por si só, não revela se um computador está passando por dificuldades**.

Pouca RAM livre não é necessariamente algo ruim. Uso de swap não é automaticamente um problema. E uma utilização elevada da CPU nem sempre significa que o processador seja o gargalo original.

É a relação entre carga de trabalho, capacidade de memória, atividade de swap e travamentos mensuráveis que revela a história mais interessante.

### E agora, qual é o próximo passo?

Quando a nova memória chegar, vou repetir os mesmos experimentos e comparar:

- RAM disponível durante cargas de trabalho normais e exigentes.
- Ocupação da swap e compressão da ZRAM.
- Pressão de memória por meio do PSI.
- Responsividade nos jogos com o Discord e um navegador abertos.
- Viabilidade de utilizar uma VM Linux junto com minhas ferramentas do dia a dia.

Talvez 12 GiB sejam suficientes para manter esta máquina útil por mais alguns anos.

Talvez eu descubra que existe outra coisa precisando de conserto.

De qualquer forma, esta vovó ainda não vai se aposentar.

*Continua: espero que com menos travamentos.*