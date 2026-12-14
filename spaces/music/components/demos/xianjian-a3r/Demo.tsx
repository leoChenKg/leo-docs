import { useState } from 'react';
import { Box, Button, ButtonBase, Dialog, Link, Stack, Typography } from '@mui/material';
import { ArrowBackRounded, OpenInNewRounded, PlayArrowRounded } from '@mui/icons-material';
import { resolveContentHref } from '../../../../../src/site-paths';

const article = { spaceSlug: 'music', relativePath: 'xianjian-a3r.md' };
const instrument = resolveContentHref('./assets/xianjian-a3r.html', article, import.meta.env.BASE_URL);
const poster = resolveContentHref('./assets/xianjian-a3r.jpg', article, import.meta.env.BASE_URL);

export default function GuitarDemo() {
  const [playing, setPlaying] = useState(false);
  const close = () => setPlaying(false);

  return <>
    <ButtonBase
      disableRipple
      aria-label="开始弹奏"
      aria-haspopup="dialog"
      onClick={() => setPlaying(true)}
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
    <Stack direction="row" alignItems="center" justifyContent="space-between" flexWrap="wrap" sx={{ mt: 1 }}>
      <Typography variant="caption" color="text.secondary">首次演奏加载约 6.4 MB</Typography>
      <Link href={instrument} target="_blank" rel="noopener" variant="body2" underline="hover"
        sx={{ display: 'inline-flex', alignItems: 'center', gap: 0.5, minHeight: 36 }}>
        单独打开<OpenInNewRounded fontSize="inherit" />
      </Link>
    </Stack>

    {/* Mount the self-contained player only for this session. Closing releases its audio and WebGL context. */}
    {playing && <Dialog fullScreen open onClose={close} aria-label="弦间 · Yamaha A3R 吉他练习" transitionDuration={0}
      slotProps={{ paper: { sx: { bgcolor: '#141517', color: '#f5f4f1' } } }}>
      <Box component="iframe" title="弦间 3D 原声吉他" src={instrument}
        sandbox="allow-scripts allow-popups allow-popups-to-escape-sandbox" allowFullScreen
        onLoad={(event) => event.currentTarget.contentWindow?.focus()}
        sx={{ display: 'block', width: '100%', flex: 1, minHeight: 0, border: 0 }} />
      <Stack direction="row" alignItems="center" justifyContent="space-between" sx={{
        borderTop: '1px solid #ffffff1b', px: { xs: 1.5, sm: 3 }, pb: 'env(safe-area-inset-bottom)',
      }}>
        <Typography variant="body2" sx={{ color: '#f1bf7b', fontWeight: 600 }}>
          C → G → Am → F
          <Box component="span" sx={{ ml: 1.5, color: '#c1bfbc', fontWeight: 400 }}>各 4 拍</Box>
        </Typography>
        {/* Leave the player its 340px minimum height on short landscape screens, plus the divider. */}
        <Button color="inherit" startIcon={<ArrowBackRounded />} onClick={close}
          sx={{ py: 0, minHeight: 'clamp(34px, 100dvh - 341px, 48px)' }}>
          返回文章
        </Button>
      </Stack>
    </Dialog>}
  </>;
}
