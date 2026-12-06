---
layout: article.njk
tags: article
lang: en
translationUrl: /pt-br/artigos/memoria-linux/
title: 'My laptop is fighting for its life: a Linux memory investigation'
summary: 'Investigating memory usage, swap, and what actually makes a small Fedora laptop slow.'
category: Linux / Performance
status: Done
date: 2026-11-18
permalink: /en/articles/linux-memory/index.html
---

> An investigation into missing RAM, suspicious boot entries, compressed memory, and the limits of an increasingly tired laptop.

### Meet the patient

Some context: I have a three-year-old Lenovo IdeaPad with a decent CPU and a rather unfortunate amount of RAM.

For the first 2 years, everything was fine. I could run VS Code, a browser, Spotify, and occasionally Discord at the same time. I could even play some games without my laptop sounding like it was preparing to leave this world. Then the crashes and performance issues started. Around the same time, Microsoft announced some *questionable* (at best) privacy-related changes, so I did what any frustrated programmer might do: I switched to Linux.

To my surprise, things initially got worse.

I started with Linux Mint, but my experience wasn't particularly smooth. At first, I assumed switching to Linux would automatically improve performance. Eventually, I learned that Linux distributions aren't magical memory-saving machines, and that desktop environments, background services, and applications all contribute to resource consumption.

After some experimentation, I settled on Fedora with Xfce, a relatively lightweight desktop environment. It was better suited to my needs, but my laptop was still an 8 GiB RAM granny, and no distribution performs miracles… Or does it?

What if some configuration changes, a little investigation, and an unreasonable amount of willpower could squeeze more life out of this machine?

That's what I decided to find out.

### The hardware

| Component | Specification |
|:---------|:-------------|
| Laptop | Lenovo IdeaPad 3 15ALC6 |
| OS | Fedora 43 (Xfce) |
| CPU | AMD Ryzen 7 5700U
| Installed RAM	| 8 GiB DDR4, 3200 MT/s |
| RAM config	| 4 GiB soldered + 4 GiB SODIMM |
| Integrated graphics | AMD Radeon |
| Linux-reported RAM | ~5.6 GiB |
| Swap	| ~5.6 GiB ZRAM |

My original plan was to build a new PC and turn this laptop into an experimental homelab machine. But after seeing current RAM prices, I decided that my dear granny deserved another chance.

I've already purchased an 8 GiB SODIMM to replace the existing 4 GiB module, bringing the system to 12 GiB. Unfortunately, my homelab ambitions will have to coexist with my budget for a little longer.

Before installing it, I wanted to understand what was actually happening.

### The mission

I have three objectives:

1. Find out why Linux recognizes significantly less RAM than the 8 GiB physically installed.
2. Run Steam games while keeping Discord and a browser open.
3. Run at least one Linux VM alongside my browser or IDE.

Ambitious? Maybe. But I refuse to let a laptop dictate my dreams.

---

## 1. The bootloader mystery: did I mess something up?

The first suspicious thing I noticed was my bootloader. Whenever I started my laptop, GRUB displayed several different versions of Fedora. Had I accidentally installed Fedora multiple times? Was I wasting resources on operating systems I wasn't even using?

I asked ChatGPT what was happening, and apparently, the answer was much less dramatic. Those entries were most likely different **Linux kernel versions**, not separate Fedora installations. The kernel is the part of the operating system responsible for fundamental tasks such as process scheduling, memory management, hardware communication, etc etc. Fedora retains older kernels so users can boot a previous version if an update causes problems.

Useful. Sensible. Very demure. Slightly disappointing for someone looking for a mystery and a miracle solution that won’t make me spend more than my salary.

Still, I wanted to verify it.

### Experiment 1: Inspecting the installed kernels

First, I checked my running kernel:

```bash
uname -r
```

Output:

```bash
7.3.4-100.fc43.x86_64
```

Then I checked which kernel packages were installed:

```bash
rpm -q kernel-core
```

Output:

```bash
kernel-core-7.2.9-100.fc43.x86_64
kernel-core-7.3.3-100.fc43.x86_64
kernel-core-7.3.4-100.fc43.x86_64
```

Finally, I inspected the bootloader entries:

```bash
sudo grubby --info=ALL
```

The output confirmed three regular kernel entries and one rescue entry, all associated with the same Fedora installation. The rescue entry provides another recovery option if regular startup fails.

### Conclusion

No accidental Fedora army was secretly occupying my laptop. Only one kernel runs at a time. Older kernels remain on disk as fallback options, but they aren't consuming RAM in the background.

**Lesson learned:** Disk storage and RAM are different resources, and multiple bootloader entries don't imply multiple running operating systems.

Thank you, next.

---

## 2. The missing RAM mystery

My laptop physically has 8 GiB of RAM, but Fedora reports only around 5.6 GiB.

That's quite a difference, especially when you don't have much memory to begin with. And even though I’m aware the hardware + system itself tends to reservate an ammount for better performance and safety, It seemed off (or maybe I just wanted to believe I could fix this, maybe, just maybe).

My Ryzen 7 5700U uses integrated Radeon graphics, meaning the GPU shares the computer's system memory rather than relying on its own dedicated physical VRAM.

Could the GPU be responsible?

### Experiment 2: Following the memory

I started with:

```bash
free -h
```

Relevant output:

```bash
               total    used    free    available
Mem:           5.6Gi   3.4Gi   184Mi       2.2Gi
Swap:          5.6Gi   1.0Gi
```

The `total` column confirmed that Linux had approximately 5.6 GiB of usable RAM.

But an important detail caught my attention: the difference between `free` and `available`.

Linux uses otherwise idle memory for things like filesystem caching. Therefore, low completely unused memory doesn't necessarily mean a system is running out of RAM.

The `available` column gives a more useful estimate of how much memory can be allocated to new applications without significant swapping.

In this case, about 2.2 GiB was estimated to be available.

Next, I inspected the kernel's boot messages:

```bash
sudo dmesg | grep -Ei 'Memory:|reserved|amdgpu|VRAM'
```

Among many lines, one stood out:

```bash
amdgpu ... VRAM: 2048M ... (2048M used)
```

There it was.

My integrated GPU had a 2 GiB VRAM allocation.

I confirmed that through the AMDGPU driver interface:

```bash
cat /sys/class/drm/card*/device/mem_info_vram_total
```

Output:

```bash
2147483648
```

That number is expressed in bytes so dividing by 1024³ gives exactly 2 GiB.

### Where the RAM went

Here's the approximate accounting:

| Memory | Amount |
| :--- | :--- |
| Physically installed | 8 GiB |
| Integrated GPU VRAM allocation | 2 GiB |
| Other reservations/accounting differences | ~0.4 GiB |
| Reported usable RAM | ~5.6 GiB |

The other difference isn't fully attributed to individual firmware and kernel reservations, but the GPU allocation explains most of the discrepancy.

I also checked the physical memory configuration with:

```bash
sudo dmidecode -t memory
```

This confirmed two 4 GB memory devices: one removable SODIMM and one soldered memory component.

So, no, I wasn't imagining things. And no, Fedora hadn't misplaced a couple of gigabytes behind the couch.

Most of that memory was unavailable to Linux because it was allocated to the integrated graphics.

![Memory allocation infographic showing 8 GiB physically installed, 2 GiB assigned to the integrated AMD Radeon GPU, 0.4 GiB used by reservations and accounting differences, and 5.6 GiB reported as usable RAM](/assets/imgs/linux-mem-1.png)

**Conclusion:** The missing RAM wasn't the result of multiple Fedora installations or an obviously broken configuration.

But while inspecting my memory statistics, something else caught my attention: Swap.

---

## 3. The unexpected hero: ZRAM

My system was already using approximately 1 GiB of swap, even when I wasn't doing anything particularly demanding. That sounded ***reeeally*** suspicious.

I knew swap allowed Linux to move memory pages out of regular RAM, but I also knew excessive swapping could make a computer painfully slow. Was swap contributing to the problem?

### A quick explanation of swapping

RAM is where applications keep data they need while running.

When Linux needs more room, it can move less actively used memory pages into swap, allowing other pages to occupy physical RAM. If an application needs those swapped-out pages again, the system retrieves them.

Traditionally, swap is stored on an SSD or HDD, which is much slower to access than RAM.

But Fedora has another trick.

### Experiment 3: Identifying the swap device

I ran:

```bash
swapon --show
```

Output:

```bash
NAME       TYPE      SIZE USED PRIO
/dev/zram0 partition 5.6G 997M  100
```

My swap wasn't stored on disk. It was using **ZRAM**.

ZRAM creates a compressed block device in RAM, allowing Linux to store memory pages in compressed form.

In other words, the system trades some CPU processing for more efficient memory usage.

![A Fedora system monitor showing ZRAM swap activity alongside RAM and memory usage, with green and orange usage graphs on a dark desktop background](/assets/imgs/linux-mem-2.png)

I checked how much physical memory it was actually consuming:

```bash
zramctl
```

Relevant output:

```bash
ALGORITHM  DATA    COMPR   TOTAL
lzo-rle    959.6M  406M    419.3M
```

This meant that approximately 960 MiB of uncompressed data was being stored using only 419 MiB of physical memory, including overhead.

The effective savings were:

```bash
959.6 MiB - 419.3 MiB = 540.3 MiB
```

So ZRAM was saving approximately **540 MiB of RAM**.

I had been investigating it as a possible culprit, only to discover it was doing its best to keep the whole operation alive.

My apologies, ZRAM.

### But was the system actually struggling?

To investigate that, I checked Linux's Pressure Stall Information:

```bash
cat /proc/pressure/memory
```

Output:

```bash
some avg10=0.00 avg60=0.00 avg300=0.00
full avg10=0.00 avg60=0.00 avg300=0.00
```

PSI measures how much time tasks spend stalled because of resource pressure.

For memory:

- `some` measures time when at least one non-idle task is stalled.
- `full` measures time when all non-idle tasks are stalled simultaneously.

The averages cover approximately 10, 60, and 300 seconds. All zeros meant no measurable memory stalls in those recent measurement windows.

Apparently, everything was fine while I was using only a terminal and browser. But that wasn't exactly the workload I wanted this laptop to handle.

Time to make things worse (one of many hobbies of mine).

---

## 4. Stress testing: How much suffering can one laptop endure?

I decided to compare a lighter workload against more demanding combinations of applications.

To observe swapping activity, I used:

```bash
vmstat 1 15
```

This collects system statistics once per second for 15 samples. The most relevant columns were:

| Column | Meaning |
| :--- | :--- |
| `swpd` | Amount of swap occupied |
| `si` | Swap-in activity |
| `so` | Swap-out activity |
| `us` | CPU time spent in user mode |
| `sy` | CPU time spent in kernel mode |
| `id` | CPU idle time |

The first `vmstat` row represents averages since boot, so I excluded it when comparing the live samples.

### Test A: Terminal + browser

My normal, relatively lightweight environment.

Results:

- Approximately 1 GiB of swap occupied.
- No active swap-in or swap-out during the measured intervals.
- Around 96–99% aggregate CPU idle time.
- No significant recent memory pressure.

Nothing unusual. Linux was keeping inactive pages in ZRAM without constantly moving them around.

### Test B: Browser + Discord + Steam + Slay the Spire 2 (only menu)

I added more applications and launched a game. This time, the results changed considerably.

Swap occupancy increased to approximately 3 GiB in an earlier run, and later samples showed it approaching the full 5.6 GiB capacity. Unlike the baseline, swap-in and swap-out activity appeared repeatedly.

One sample recorded:

```bash
si       so
137112   317176
```

These figures are in KiB per second. That represents approximately 134 MiB/s being swapped in and 310 MiB/s being swapped out. Linux was suddenly doing a great deal more memory-management work.

Still, I wanted stronger evidence that this activity was affecting the system rather than just looking alarming. So I increased the workload.

### Test C: Browser + Discord + Steam + Chants of Sennaar (playing) + Spotify

At this point, I may have been trying to kill my laptop.

I wanted to reproduce my real multitasking habits, so I launched a more demanding game and kept several other applications running.

This is what I observed:

```bash
Mem:   5.6Gi total   5.3Gi used   335Mi available
Swap:  5.6Gi total   5.6Gi used     0B free
```

My configured ZRAM swap was full. Then I checked its physical memory consumption:

```bash
DATA  COMPR  TOTAL
4.9G  2.1G   2.1G
```

ZRAM was still compressing effectively, but it was now occupying approximately 2.1 GiB of physical RAM to store around 4.9 GiB of uncompressed data.

Compression was helping, but it couldn't create unlimited memory.

The most revealing result came from PSI:

```bash
some avg10=7.49
full avg10=6.98
```

These results indicated that, over the preceding 10-second window, the system had experienced measurable memory stalls.

The `full` value of 6.98% corresponds to roughly 0.7 seconds of time when all non-idle tasks were stalled simultaneously.

And during the same experiment, `vmstat` showed sustained swap activity and very high kernel-mode CPU usage, sometimes around 80%.

The processor was spending a substantial amount of its time executing kernel operations rather than application code.

The evidence doesn't establish exactly which kernel functions consumed that time, but memory reclaim and ZRAM operations are strong suspects given the simultaneous swap activity.

This pattern is consistent with severe memory pressure and possible memory thrashing.

I think we've finally found a worthwhile suspect.

### Test D: What happens after closing the game?

I closed the demanding workload and checked again.

| Metric | During stress | After closing |
| :--- | :--- | :--- |
| Available RAM | 335 MiB | 1.8 GiB |
| Swap occupied | 5.6 GiB | 2.4 GiB |
| ZRAM physical allocation | 2.1 GiB | ~838 MiB |
| PSI `full avg10` | 6.98% | 0.00% |

Memory availability recovered, swap occupancy decreased, and recent memory stalls were no longer measurable. The system behaved much more comfortably after the demanding workload ended.

![Linux system monitor displaying the recovered memory state after closing the demanding workload, with 1.8 GiB available RAM, 2.4 GiB swap occupied, and 838 MiB of ZRAM physical allocation; PSI full avg10 is 0.00 percent](/assets/imgs/linux-mem-3.png)

### What the experiments actually proved

My results support a consistent pattern:

1. Under light workloads, memory pressure remains low.
2. Adding demanding applications increases swap occupancy and swap activity.
3. Under the heaviest tested workload, ZRAM reaches capacity and Linux reports measurable memory stalls.
4. After the workload ends, memory availability and pressure metrics recover.

**The evidence strongly supports insufficient memory capacity as a major bottleneck for my heavier workloads.**

It doesn't prove that RAM explains every crash, every game bug, or every performance issue I've experienced.

But it gives me a measurable problem instead of another vague suspicion.

And, after all this, I'd call that progress.

---

## 5. Can 12 GiB save this granny?

Now comes the interesting question.

My laptop currently has 4 GiB soldered RAM and a removable 4 GiB SODIMM.

I've purchased an 8 GiB module to replace the removable one.

Assuming the GPU and other reservations remain approximately the same:

| Configuration | Installed RAM | Estimated Linux-usable RAM |
| :--- | :--- | :--- |
| Current | 8 GiB | ~5.6 GiB |
| Upgraded | 12 GiB | ~9.6 GiB |

That would provide approximately **71% more usable physical RAM**.

It won't transform the integrated Radeon graphics into a dedicated gaming GPU, but it should give Linux much more room to keep applications' actively used pages in ordinary RAM.

For my two main goals, I'm cautiously optimistic.

Gaming with Discord and a browser open should become more realistic, particularly with lighter games. Running one modest Linux VM alongside a browser or IDE should also be possible. A VM allocated 2–3 GiB would be a reasonable starting point, depending on the guest operating system and workload.

I briefly considered reducing the GPU's preallocated memory or switching to an even lighter distribution. But gaming is important to me, and changing the graphics allocation could introduce its own trade-offs.

As for distributions, Fedora Xfce is already fairly lightweight. I could probably save some memory with a more minimal desktop environment, but I wouldn't expect that alone to overcome the capacity limitations demonstrated by these tests.

So, for now, I'm keeping Fedora, keeping ZRAM, and waiting to see what four more gigabytes can accomplish.

---

## 6. Conclusion: No miracles, just measurements

Unfortunately, configuration changes and sheer determination cannot manufacture physical RAM.

But this investigation was worth doing.

I started by suspecting a broken Fedora installation, only to learn how Linux manages multiple kernels.

Then I investigated the missing RAM and discovered the role of integrated GPU memory reservations.

I became suspicious of swap, only to find that ZRAM was actually helping me conserve memory.

And finally, by comparing different workloads, I found evidence of a real memory bottleneck.

There's still plenty I don't understand. Why did my laptop handle similar applications more comfortably a few years ago? Is the difference entirely due to growing software requirements, or are there other factors involved? Why does the firmware report a 16 GB maximum while the laptop's documented configuration lists 12 GB? And could a different memory-management configuration improve responsiveness without introducing new problems?

Those are questions for another investigation.

For now, my biggest lesson is that **resource usage alone doesn't tell you whether a computer is struggling**.

Low free RAM isn't necessarily bad. Swap usage isn't automatically a problem. And high CPU usage doesn't always mean the CPU is the original bottleneck.

It's the relationship between workload, memory capacity, swap activity, and measurable stalls that tells the more interesting story.

### What's next?

When the new RAM arrives, I'll repeat the same experiments and compare:

- Available RAM during normal and demanding workloads.
- Swap occupancy and ZRAM compression.
- Memory pressure through PSI.
- Gaming responsiveness with Discord and a browser running.
- The feasibility of using a Linux VM alongside my everyday tools.

Maybe 12 GiB will be enough to keep this machine useful for a few more years.

Maybe I'll discover something else that needs fixing.

Either way, this granny isn't retiring just yet.

*To be continued: hopefully with fewer crashes.*