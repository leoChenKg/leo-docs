import { useCallback, useEffect, useRef, useState } from 'react';
import {
  Alert, Box, Button, MenuItem, Stack, TextField, ToggleButton, Typography,
} from '@mui/material';
import { HearingRounded, PlayArrowRounded, StopRounded } from '@mui/icons-material';

// 按半音升序列出大三和弦，保留三度叠置的字母拼写。
const majorTriads = [
  'C E G', 'D♭ F A♭', 'D F♯ A', 'E♭ G B♭', 'E G♯ B', 'F A C',
  'F♯ A♯ C♯', 'G B D', 'A♭ C E♭', 'A C♯ E', 'B♭ D F', 'B D♯ F♯',
].map((notes) => notes.split(' '));
const accidentals = ['♭♭', '♭', '', '♯', '♯♯'];
const qualities = [
  { name: '大三', suffix: '', changes: [0, 0, 0], thirds: '4 + 3' },
  { name: '小三', suffix: 'm', changes: [0, -1, 0], thirds: '3 + 4' },
  { name: '减三', suffix: 'dim', changes: [0, -1, -1], thirds: '3 + 3' },
  { name: '增三', suffix: 'aug', changes: [0, 0, 1], thirds: '4 + 4' },
];
const positions = ['原位', '第一转位', '第二转位'];
const roles = ['根音', '三音', '五音'];
const tuning = [55, 59, 64]; // 3、2、1 弦的空弦 MIDI 音高 G3、B3、E4
const cShapes = [[5, 5, 3], [9, 8, 8], [12, 13, 12]];

function getVoicing(root: number, quality: number, inversion: number) {
  const shape = cShapes[inversion];
  // 为降低三音或五音预留一品，比较同一转位的四种性质时保持图窗固定。
  const first = Math.min(...shape) - 1;
  const firstFret = (first + root) % 12;
  const shift = firstFret - first;
  const notes = shape.map((base, index) => {
    const degree = (inversion + index) % 3;
    const change = qualities[quality].changes[degree];
    const original = majorTriads[root][degree];
    const name = original[0] + accidentals[accidentals.indexOf(original.slice(1)) + change];
    const fret = base + shift + change;
    const frequency = 440 * 2 ** ((tuning[index] + fret - 69) / 12);
    return { name, degree, fret, frequency, string: 3 - index };
  });
  const symbol = majorTriads[root][0] + qualities[quality].suffix + (inversion ? '/' + notes[0].name : '');
  return { symbol, notes, firstFret, quality };
}

function usePlayback() {
  const panel = useRef<HTMLDivElement>(null);
  const current = useRef<AudioContext | null>(null);
  const [playing, setPlaying] = useState(false);
  const [failed, setFailed] = useState(false);

  const stop = useCallback(() => {
    const context = current.current;
    current.current = null;
    if (context && context.state !== 'closed') void context.close().catch(() => {});
    setPlaying(false);
    setFailed(false);
  }, []);

  useEffect(() => {
    const preview = panel.current?.closest<HTMLElement>('[role="tabpanel"]');
    const onHide = () => { if (document.hidden || preview?.hidden) stop(); };
    const observer = new MutationObserver(onHide);
    if (preview) observer.observe(preview, { attributes: true, attributeFilter: ['hidden'] });
    document.addEventListener('visibilitychange', onHide);
    return () => {
      observer.disconnect();
      document.removeEventListener('visibilitychange', onHide);
      stop();
    };
  }, [stop]);

  async function play({ notes }: ReturnType<typeof getVoicing>, arpeggio = false) {
    stop();
    let context: AudioContext | null = null;
    try {
      context = new AudioContext();
      current.current = context;
      setPlaying(true);
      if (context.state !== 'running') await context.resume();
      if (current.current !== context) return;
      if (context.state !== 'running') throw new Error();
      const start = context.currentTime + 0.02;
      for (const [index, note] of notes.entries()) {
        const tone = context.createOscillator();
        const gain = context.createGain();
        const at = start + (arpeggio ? index * 0.58 : 0);
        const end = at + (arpeggio ? 0.95 : 1.65);
        tone.type = 'triangle';
        tone.frequency.value = note.frequency;
        gain.gain.setValueAtTime(0, at);
        gain.gain.linearRampToValueAtTime(0.13, at + 0.015);
        gain.gain.exponentialRampToValueAtTime(0.075, at + 0.24);
        gain.gain.exponentialRampToValueAtTime(0.0001, end);
        tone.connect(gain).connect(context.destination);
        if (index === notes.length - 1) {
          tone.onended = () => { if (current.current === context) stop(); };
        }
        tone.start(at);
        tone.stop(end);
      }
    } catch {
      if (current.current !== context) return;
      stop();
      setFailed(true);
    }
  }
  return { panel, stop, play, playing, failed };
}

function Fretboard({ symbol, notes, firstFret, quality }: ReturnType<typeof getVoicing>) {
  const frets = Array.from({ length: 5 }, (_, i) => firstFret + i);
  const label = notes.map((n) => n.string + ' 弦 ' + n.fret + ' 品，' + roles[n.degree] + ' ' + n.name);
  return <Box sx={{ borderRadius: 2, p: { xs: 1, sm: 2 }, bgcolor: 'action.hover' }}>
    <Box role="status" sx={{ display: 'flex', alignItems: 'baseline', flexWrap: 'wrap', columnGap: 1.5, mb: 1 }}>
      <Typography component="span" sx={{ fontSize: 25, fontWeight: 700 }}>{symbol}</Typography>
      <Typography component="span" sx={{ fontWeight: 600 }}>{notes.map((n) => n.name).join(' · ')}</Typography>
      <Typography component="span" variant="body2" color="text.secondary" sx={{ ml: 'auto' }}>
        3 → 1 弦　<strong>{notes.map((n) => n.fret).join('–')}</strong>
      </Typography>
    </Box>
    <Box role="img" aria-label={label.join('。')} sx={{
      display: 'grid', gridTemplateColumns: '2.5em repeat(5, minmax(0, 1fr)) 2.5em',
      alignItems: 'center', textAlign: 'center', color: 'text.secondary', fontSize: 13,
      fontVariantNumeric: 'tabular-nums',
    }}>
      <Box>品位</Box>
      {frets.map((fret) => <Box key={fret}>{fret === 0 ? '空弦' : fret}</Box>)}
      <Box />
      {[...notes].reverse().map((note) => <Box key={note.string} sx={{ display: 'contents' }}>
        <Box sx={{ whiteSpace: 'nowrap' }}>{note.string} 弦</Box>
        {frets.map((fret) => <Box key={fret} sx={{
          height: 48, display: 'grid', placeItems: 'center', position: 'relative',
          borderRight: fret === 0 ? 3 : 1,
          borderLeft: fret === firstFret && fret > 0 ? 1 : 0,
          borderColor: (theme) => theme.palette.mode === 'dark' ? 'grey.700' : 'grey.300',
          '&::before': { content: '""', position: 'absolute', insetInline: 0, height: note.string + 'px',
            bgcolor: 'text.secondary', opacity: 0.6 },
        }}>
          {fret === note.fret && <Box component="span" sx={(theme) => ({
            display: 'grid', placeItems: 'center', position: 'relative', borderRadius: '50%',
            width: 'min(100%, 36px)', aspectRatio: '1', whiteSpace: 'nowrap', fontWeight: 700,
            fontSize: note.name.length > 2 ? 12 : 14,
            bgcolor: ['#1767b0', '#08796d', '#76539f'][note.degree], color: '#fff',
            outline: '2px solid ' + theme.palette.background.default,
          })}>{note.name}</Box>}
        </Box>)}
        <Box>{roles[note.degree]}</Box>
      </Box>)}
    </Box>
    <Typography variant="body2" color="text.secondary" sx={{ mt: 1.25, textAlign: 'center' }}>
      按三度叠置　<strong>{[...notes].sort((a, b) => a.degree - b.degree).map((n) => n.name).join(' → ')}</strong>
      {'　'}<Box component="span" sx={{ whiteSpace: 'nowrap' }}>{qualities[quality].thirds} 个半音</Box>
    </Typography>
  </Box>;
}

export default function GuitarTriadsDemo() {
  const [root, setRoot] = useState(0);
  const [inversion, setInversion] = useState(0);
  const [quality, setQuality] = useState(0);
  const [quiz, setQuiz] = useState<{ answer: number; guess?: number } | null>(null);
  const { panel, stop, play, playing, failed } = usePlayback();
  const guess = quiz?.guess;
  const hidden = quiz !== null && guess === undefined;
  const voicing = getVoicing(root, quiz?.answer ?? quality, inversion);

  function ask() {
    const answer = Math.floor(Math.random() * qualities.length);
    setQuiz({ answer });
    void play(getVoicing(root, answer, inversion));
  }

  return <Stack ref={panel} spacing={1.75} sx={{ minWidth: 0 }}>
    <Box sx={{ display: 'flex', gap: 1.25, flexWrap: 'wrap', alignItems: 'center' }}>
      <TextField select variant="filled" size="small" label="根音" value={root} disabled={!!quiz}
        onChange={(event) => { stop(); setRoot(Number(event.target.value)); }} sx={{ flex: '1 0 80px' }}>
        {majorTriads.map(([name], index) => <MenuItem key={name} value={index}>{name}</MenuItem>)}
      </TextField>
      <TextField select variant="filled" size="small" label="位置" value={inversion} disabled={!!quiz}
        onChange={(event) => { stop(); setInversion(Number(event.target.value)); }} sx={{ flex: '1 0 120px' }}>
        {positions.map((name, index) => <MenuItem key={name} value={index}>{name}</MenuItem>)}
      </TextField>
      <Button variant="outlined" startIcon={<HearingRounded />} sx={{ flex: '1 0 auto', minHeight: 44 }}
        onClick={() => { if (quiz) { stop(); setQuiz(null); } else ask(); }}>
        {quiz ? '退出自测' : '听辨自测'}
      </Button>
    </Box>
    {quiz && <Typography variant="body2" role="status">
      {guess === undefined ? '听一听，选出和弦性质。可以反复听齐奏，或从低到高分开听。'
        : (guess === quiz.answer ? '答对了！' : '你选了' + qualities[guess].name + '和弦。') +
          '这次听到的是' + qualities[quiz.answer].name + '和弦。'}
    </Typography>}
    <Box role="group" aria-label="和弦性质" sx={{ display: 'grid', gridTemplateColumns: 'repeat(4, 1fr)', gap: 0.75 }}>
      {qualities.map(({ name }, index) => <ToggleButton key={name} value={index} color="primary"
        selected={!hidden && (quiz?.answer ?? quality) === index}
        disabled={guess !== undefined}
        onChange={() => {
          if (quiz) {
            if (hidden) setQuiz({ ...quiz, guess: index });
          } else {
            stop();
            setQuality(index);
          }
        }}
        sx={{ minHeight: 44, p: 0.5, fontWeight: 600, '&.Mui-selected.Mui-disabled': { color: 'primary.main' } }}
      >{name}</ToggleButton>)}
    </Box>
    {!hidden && <Fretboard {...voicing} />}
    <Box sx={{ display: 'flex', gap: 1, flexWrap: 'wrap', '& button': { px: 1.25, minWidth: 0, minHeight: 44, flex: '1 0 auto' } }}>
      <Button variant="contained" startIcon={<PlayArrowRounded />} onClick={() => void play(voicing)}>听齐奏</Button>
      <Button variant="outlined" onClick={() => void play(voicing, true)}>听分解</Button>
      <Button disabled={!playing} startIcon={<StopRounded />} onClick={stop}>停止</Button>
      {guess !== undefined && guess !== quiz?.answer &&
        <Button variant="outlined" onClick={() => void play(getVoicing(root, guess, inversion))}>听我的选择</Button>}
      {quiz && !hidden && <Button variant="outlined" onClick={ask}>下一题</Button>}
    </Box>
    {failed && <Alert severity="warning">无法播放参考音，请重试或换用支持音频的浏览器。退出自测后可看指板练习。</Alert>}
  </Stack>;
}
