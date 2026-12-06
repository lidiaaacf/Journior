---
layout: article.njk
tags: article
lang: en
translationUrl: /pt-br/artigos/panic-kernel/
title: 'Panic! At the Kernel: High Hopes, Low Stability'
summary: 'An attempt to give my aging laptop a little more breathing room turned into a series of unexpected crashes, kernel panics, and a rather disappointing hardware investigation.'
category: Linux / Performance
status: Done
date: 2026-12-06
permalink: /en/articles/panic-kernel/index.html
---

> An attempt to give my aging laptop a little more breathing room turned into a series of unexpected crashes, kernel panics, and a rather disappointing hardware investigation.

## 7. High hopes: The long-awaited RAM upgrade

If you remember my previous investigation, you'll know that my Lenovo IdeaPad was struggling with its 8 GiB of installed RAM. After several experiments, I found evidence that memory pressure was becoming a serious bottleneck whenever I tried to run demanding applications alongside my usual multitasking environment.

The solution seemed relatively straightforward: replace the removable 4 GiB SODIMM with an 8 GiB module. This would bring my laptop to 12 GiB of physical RAM, while keeping the original 4 GiB soldered memory.

After checking Lenovo's documentation, I found that this configuration was officially supported.

I purchased a **Crucial Basics CB8GS3200**, an 8 GB DDR4-3200 SODIMM module.

On paper, everything looked right:

| Specification | New memory module |
| :--- | :--- |
| Manufacturer | Crucial (Micron) |
| Model | CB8GS3200 |
| Capacity | 8 GB |
| Technology | DDR4 |
| Advertised speed | 3200 MT/s |
| Form factor | SODIMM |
| Voltage | 1.2 V |

The laptop's documented configuration also supported 4 GB of soldered memory paired with an 8 GB SODIMM. In other words, this wasn't an attempt to install an unsupported memory configuration.

I had checked the documentation, purchased a module with the expected specifications, and was finally ready to give this granny some breathing room.

What could possibly go wrong?

Apparently, quite a lot.

---

## 8. The first installation: Welcome to Kernel Panic

I followed Lenovo's hardware maintenance documentation throughout the installation process, taking the recommended safety precautions and consulting additional documentation whenever I encountered something I wasn't sure about.

After replacing the original 4 GB SODIMM with the new 8 GB module, I closed the laptop and powered it on.

The first good sign was that Fedora successfully recognized the new memory. I immediately checked the available memory using:

```bash
free -h
```

![Terminal window running free -h, showing approximately 12 GiB of total memory and 9.6 GiB of memory usable by Linux](/assets/imgs/panic-kernel-1.png)

The system recognized approximately 12 GiB of installed memory, with around 9.6 GiB reported as usable by Linux.

Finally! Four extra gigabytes!

I was excited to see whether the upgrade would improve the performance issues I'd been dealing with for so long. Unfortunately, I barely had time to celebrate.

After less than two minutes of use, the screen started displaying graphical corruption: colored pixels, visual artifacts, and eventually a complete freeze. Then came the kernel panic.

![Photograph of a laptop and an external monitor, both showing a dark Fedora kernel panic screen after a memory upgrade. Visible text includes stack-protector: Kernel stack is corrupted and intel_pstate_verify_cpu_policy. The displays are dim and crowded with crash output, while the surrounding desk and room remain visible.](/assets/imgs/panic-kernel-2.png)

The photograph I managed to recover shows the panic output across both displays. Some of the visible messages include:

```text
stack-protector: Kernel stack is corrupted
```

Another portion of the panic output displayed a reference to:

```text
intel_pstate_verify_cpu_policy
```

I couldn't fully investigate the stack trace at that moment, partly because the panic information was split across my laptop's display and the external monitor.

I had successfully installed the RAM.

I had successfully booted Fedora.

And somehow, my laptop was already falling apart.

Time to investigate.

---

## 9. The second installation: Maybe I did something wrong?

My first suspicion was that I had made a mistake during installation.

Perhaps the module wasn't seated correctly. Maybe I had disturbed something while opening the laptop, or failed to secure a component properly. So I opened the machine again.

Following the same safety precautions, I inspected the memory slot and the surrounding components. I couldn't identify anything obviously wrong, but I decided to reinstall the module anyway.

Once everything was closed, I powered the laptop on again. This time, I wanted to investigate the system logs before attempting anything demanding.

### Experiment 4: Looking for clues in journalctl

I used `journalctl` to inspect the system logs around the previous failures, focusing on the messages recorded shortly before the system went down.

Unfortunately, I no longer have the original terminal screenshots or the exact filtering command I used.

However, I remember finding several suspicious messages:

- Problems involving the local clock, which appeared to fall back to the global clock.
- Errors related to recognizing an external peripheral through HDMI.
- Messages indicating insufficient memory for essential system operations.

The logs varied slightly between attempts, but the general pattern was similar: different parts of the system appeared to encounter problems before the machine became unresponsive.

I want to be careful here. These messages don't necessarily indicate independent hardware failures, nor do they prove that memory pressure was the direct cause of every error.

They were simply the symptoms I could observe during an increasingly unstable system.

At first, things seemed relatively normal.

Then I opened the browser. The entire system froze.

This time, I didn't see the same kernel panic screen. The laptop simply restarted on its own. I repeated the process a couple more times, and the behavior remained broadly consistent:

1. Fedora booted successfully.
2. The system recognized the full 12 GiB configuration.
3. Everything appeared functional for a short period.
4. Opening applications triggered freezes or unexpected restarts.

Something was clearly wrong, but I still couldn't identify exactly what.

---

## 10. The third installation: Was I tightening something too much?

At this point, I started questioning whether the physical installation itself was responsible.

During the previous attempts, I had completely closed and secured the laptop after replacing the memory.

For the third attempt, I decided to leave the bottom cover less tightly secured.

My reasoning was that perhaps I had applied excessive pressure while fastening the screws, potentially affecting a component or connection inside the machine. I don't have enough evidence to establish that this was actually happening, but I wanted to investigate the possibility.

Surprisingly, the result was different.

Instead of crashing almost immediately, the laptop remained functional for approximately 30–40 minutes. That was considerably longer than before.

For a moment, I thought I had finally found the problem. Maybe something was being physically pressed against the motherboard. Maybe a connection was unstable. Maybe I had accidentally introduced a mechanical issue during the installation.

Unfortunately, my optimism didn't last. After approximately 40 minutes, the system froze again.

I restarted the laptop and inspected the logs. The same general pattern appeared, with variations in the individual messages. At this point, I decided that continuing to experiment wasn't worth the risk. I didn't want to turn a relatively simple RAM upgrade into a motherboard repair.

It was time to put the original memory back.

---

## 11. Back to square one: The original RAM returns

I removed the new Crucial module and reinstalled the original 4 GB SODIMM. This time, I closed the laptop normally, secured the screws carefully, and powered it on. Everything worked.

No graphical corruption. No unexpected restarts. No kernel panic.

I used the machine normally (and been using for days until now, the moment I’m writing this), and it behaved as reliably as it had before the upgrade. More importantly, the stability persisted even after I properly secured the bottom cover.

This result significantly weakened my previous theory about excessive physical pressure during installation. If the screws or the laptop's enclosure were independently responsible for the problem, I would have expected at least some instability to remain after reinstalling the original memory.

Instead, the system returned to normal operation. The strongest remaining suspect was the new memory module, or something about its interaction with the laptop's memory subsystem.

### Experiment 5: Comparing the two configurations

Here's a summary of what happened:

| Configuration | RAM recognized | Observed behavior |
| :--- | :--- | :--- |
| Original 4 GB SODIMM + 4 GB soldered | 8 GiB | Stable |
| New 8 GB SODIMM + 4 GB soldered | 12 GiB | Repeated freezes and crashes |
| Original 4 GB SODIMM + 4 GB soldered (again) | 8 GiB | Stable |

The important detail is that the new module was successfully recognized every time. The problem wasn't that Fedora failed to detect the memory or that the laptop couldn't boot with 12 GiB installed.

It was that the system became unstable during normal operation. And that's an important distinction. **Recognizing a memory module doesn't necessarily mean that the module is functioning reliably.**

---

## 12. Compatible doesn't always mean functional

One question remained: was the new memory actually defective?

Unfortunately, I couldn't answer that conclusively. The Crucial CB8GS3200 matched the expected specifications, and Lenovo's documentation supported the 4 GB soldered + 8 GB SODIMM configuration. So, this wasn't an obvious compatibility mistake.

However, there are several possible explanations for what happened:

**1. A defective memory module**

The module could have had a physical defect or an electrical problem that caused instability during memory operations.

**2. An issue involving memory communication**

Even if the specifications matched, there could have been an issue involving the interaction between the new module, the integrated memory controller, and the existing soldered memory.

**3. Another hardware or firmware-related problem**

Although the behavior strongly correlated with the new module, I couldn't completely exclude other hardware or firmware-related causes.

Without additional testing, choosing one explanation would be speculation.

### What about MemTest?

I would have liked to run a proper memory diagnostic, such as MemTest86, to investigate the module more thoroughly.

Unfortunately, because of my schedule and other commitments, I couldn't dedicate enough time to a complete testing process.

That meant I never obtained a definitive result proving whether the memory contained defective cells or whether the instability originated elsewhere in the memory subsystem.

I also lost the terminal screenshots I had captured during the investigation after an unsuccessful cleanup of my phone's images.

So, unfortunately, some of the detailed journal entries and diagnostic output are gone.

Not exactly ideal for someone writing an investigative article. Not very Sherlock Tech Holmes of me, I know.

### The decision: Returning the module

Given the repeated crashes, the stable behavior with the original memory, and the lack of time for further testing, I decided to request a refund.

With RAM prices being what they are, keeping a potentially defective module just to have another troubleshooting project is not something I can afford. Sometimes the most sensible solution is admitting that an experiment has reached its limits.

Curiosity: While writing this I went to check the module I bought at amazon so i could get the technical details for the article and boom: 

The price went from R$459,99 to R$752,40. In 13 days. 

Great time to be alive y’all.

![Amazon RAM listing showing the price rise from R$459,99 to R$752,40 in 13 days, conveying frustration at the sharp increase](/assets/imgs/panic-kernel-3.png)

---

## 13. Conclusion: High hopes, low stability

Well, that didn't go according to plan.

I started this experiment expecting a relatively straightforward hardware upgrade that would give my laptop enough memory to handle more demanding workloads.

Instead, I ended up with three installation attempts, multiple unexpected restarts, graphical corruption, and a kernel panic.

Still, the experiment wasn't entirely wasted.

There were a few important lessons:

- A hardware configuration being officially supported doesn't guarantee that an individual memory module will work correctly.
- Successfully recognizing the full memory capacity doesn't prove that the memory is stable.
- System logs can reveal useful clues, but messages appearing before a crash aren't necessarily its root cause.
- Changing one variable at a time is important when investigating hardware problems.
- And perhaps most importantly, knowing when to stop an experiment can save you from making an already expensive problem even worse.

The strongest evidence points toward the new memory module or its interaction with the laptop's memory subsystem, but I couldn't establish the exact cause.

For now, I'm back to my original 8 GiB configuration. My plans of reaching 12 GiB have been postponed, and my laptop remains the same memory-starved granny it was before.

At least she's stable.

### What's next?

Unfortunately, I've reached a point where budget-friendly options and my very real need for a better machine don't seem to coexist anymore.

It looks like I'll eventually have to buy a new laptop, even though that's far from ideal. Apparently, the worst possible time to buy RAM is always tomorrow.

Whatever I decide to do, there are a few things I'll remember for my next hardware investigations:

- Record the complete module specifications.
- Verify the memory configuration after installation.
- Run a proper memory diagnostic before booting into the usual desktop environment.
- Monitor system stability under controlled workloads.
- Compare memory pressure, swap activity, and application responsiveness against the original configuration.

I'll also make sure to keep proper backups of my diagnostic screenshots.

Because apparently, troubleshooting hardware wasn't enough. I also needed to troubleshoot my backup strategy.

*To be continued: and hopefully, with even higher hopes and much fewer kernel panics.*