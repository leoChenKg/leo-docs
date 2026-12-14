import { useEffect, useRef, useState } from 'react';
import { Box, Button, ButtonBase, Dialog, Link, Stack, Typography } from '@mui/material';
import { ArrowBackRounded, MusicNoteRounded, OpenInNewRounded, PlayArrowRounded } from '@mui/icons-material';
import { resolveContentHref } from '../../../../../src/site-paths';

const article = { spaceSlug: 'music', relativePath: 'xianjian-a3r.md' };
const instrument = resolveContentHref('./assets/xianjian-a3r.html', article, import.meta.env.BASE_URL);
const poster = resolveContentHref('./assets/xianjian-a3r.jpg', article, import.meta.env.BASE_URL);

export default function GuitarDemo() {
  const [entry, setEntry] = useState<'guitar' | 'scale' | null>(null);
  const [scaleMode, setScaleMode] = useState(false);
  const frame = useRef<HTMLIFrameElement>(null);
  const open = (mode: 'guitar' | 'scale') => {
    setScaleMode(mode === 'scale');
    setEntry(mode);
  };
  const close = () => setEntry(null);

  useEffect(() => {
    if (!entry) return;
    // A sandboxed frame has an opaque origin. Only accept the mounted player's mode.
    function onMode(event: MessageEvent) {
      if (event.source && event.source === frame.current?.contentWindow && event.data?.type === 'xianjian:mode') {
        setScaleMode(event.data.mode === 'scale');
      }
    }
    window.addEventListener('message', onMode);
    return () => window.removeEventListener('message', onMode);
  }, [entry]);

  return <>
    <ButtonBase
      disableRipple
      aria-label="开始弹奏"
      aria-haspopup="dialog"
      onClick={() => open('guitar')}
      sx={{
        display: 'block', width: '100%', containerType: 'inline-size',
        bgcolor: '#151618', borderRadius: 1, overflow: 'hidden',
        '&.Mui-focusVisible': { outline: '3px solid', outlineColor: 'primary.main', outlineOffset: 3 },
        '&:hover > span': { bgcolor: '#ffda9e' },
      }}
    >
      <Box component="img" src={poster} alt="G 和弦指法，亮点标出第 6、5、1 弦的按弦位置"
        width={1710} height={659} sx={{ display: 'block', width: '100%', height: 'auto' }} />
      <Box component="span" sx={{
        display: 'inline-flex', alignItems: 'center', justifyContent: 'center', gap: 0.5,
        position: 'absolute', bottom: '12%', right: '9%', height: 44, px: 2.5,
        borderRadius: 6, bgcolor: '#f1bf7b', color: '#251a0d', fontSize: 16, fontWeight: 650,
        '@container (max-width: 340px)': { position: 'static', mb: 2 },
      }}>
        <PlayArrowRounded />开始弹奏
      </Box>
    </ButtonBase>
    <Stack direction="row" alignItems="center" flexWrap="wrap" columnGap={1.5} sx={{ mt: 1, containerType: 'inline-size' }}>
      <Button size="small" aria-haspopup="dialog" startIcon={<MusicNoteRounded />} onClick={() => open('scale')}>
        练习音阶
      </Button>
      <Typography variant="caption" color="text.secondary"
        sx={{ '@container (max-width: 315px)': { order: 1, flexBasis: '100%' } }}>
        首次演奏加载约 6.4 MB
      </Typography>
      <Link href={instrument} target="_blank" rel="noopener" variant="body2" underline="hover"
        sx={{ display: 'inline-flex', alignItems: 'center', gap: 0.5, minHeight: 36, ml: 'auto' }}>
        单独打开<OpenInNewRounded fontSize="inherit" />
      </Link>
    </Stack>

    {/* Closing the player releases its audio and WebGL context. */}
    {entry && <Dialog fullScreen open onClose={close} aria-label="弦间 · Yamaha A3R 吉他练习" transitionDuration={0}
      slotProps={{ paper: { sx: { bgcolor: '#141517', color: '#f5f4f1' } } }}>
      <Box component="iframe" ref={frame} title="弦间 3D 原声吉他" src={entry === 'scale' ? instrument + '#scale' : instrument}
        sandbox="allow-scripts allow-popups allow-popups-to-escape-sandbox" allowFullScreen
        onLoad={(event) => event.currentTarget.contentWindow?.focus()}
        sx={{ display: 'block', width: '100%', flex: 1, minHeight: 0, border: 0 }} />
      <Stack direction="row" alignItems="center" justifyContent="space-between" sx={{
        borderTop: '1px solid #ffffff1b', px: { xs: 1.5, sm: 3 }, pb: 'env(safe-area-inset-bottom)',
      }}>
        <Typography variant="body2" sx={{
          color: '#f1bf7b', fontWeight: 600, whiteSpace: 'nowrap', '@media (max-width: 359px)': { fontSize: 12 },
        }}>
          {scaleMode ? '金色双圈是主音' : 'C → G → Am → F'}
          <Box component="span" sx={{ ml: 1.5, color: '#c1bfbc', fontWeight: 400 }}>
            {scaleMode ? '点音名找同名音' : '各 4 拍'}
          </Box>
        </Typography>
        {/* Leave the player its 340px minimum height on short landscape screens, plus the divider. */}
        <Button color="inherit" startIcon={<ArrowBackRounded />} onClick={close}
          sx={{ py: 0, flexShrink: 0, minHeight: 'clamp(34px, 100dvh - 341px, 48px)' }}>
          返回文章
        </Button>
      </Stack>
    </Dialog>}
  </>;
}
