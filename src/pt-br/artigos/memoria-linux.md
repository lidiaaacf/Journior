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

> **Status:** Investigação em andamento. Aqui estão perguntas e testes planejados, não conclusões.

## O problema

Meu notebook tem aproximadamente 6 GiB de RAM utilizável. Quero entender por que fica lento durante meus estudos antes de alterar suas configurações.

## O que quero descobrir

- Quanta memória está realmente disponível no uso cotidiano?
- Quais processos contribuem mais para a pressão de memória?
- Qual é o papel de swap, zram e cache?
- A ampliação planejada de RAM melhora o uso que realmente importa?

## Observações iniciais

*Insira aqui suas medidas reais.*

```bash
free -h
swapon --show
ps aux --sort=-rss | head -20
```

## Experimentos

*Descreva o ambiente, as hipóteses, as mudanças isoladas e os resultados.*

## Conclusão

*Escreva quando tiver evidências suficientes. Não tem problema deixar dúvidas em aberto.*
