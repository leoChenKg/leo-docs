import { useState } from 'react';
import { Box, Button, ButtonBase, Dialog, Link, Stack, Typography } from '@mui/material';
import {
  ArrowBackRounded, ArrowForwardRounded, DirectionsWalkRounded, GridViewRounded,
  OpenInNewRounded, PlayArrowRounded, ViewInArRounded,
} from '@mui/icons-material';
import { resolveContentHref } from '../../../../../src/site-paths';

const article = { spaceSlug: 'home-design', relativePath: 'home-134.md' };
const asset = (file: string) => resolveContentHref(`./assets/home-134/${file}`, article, import.meta.env.BASE_URL);
const tour = asset('tour.html');
const views = [
  { id: 'bird', title: '鸟瞰全屋', Icon: ViewInArRounded },
  { id: 'plan', title: '平面布局', Icon: GridViewRounded },
  { id: 'walk', title: '第一人称', Icon: DirectionsWalkRounded },
] as const;
const rooms = [
  { id: 'living', title: '客厅', alt: '从沙发与电视墙之间望向窗边摇椅' },
  { id: 'music', title: '音乐工作区', alt: '奶咖色墙上的三把吉他和靠墙的电钢琴' },
  { id: 'laundry', title: '洗烘区', alt: '窗边嵌入柜体的银灰色洗烘套装' },
] as const;
type View = (typeof views)[number]['id'] | (typeof rooms)[number]['id'];

export default function HomeTour() {
  const [view, setView] = useState<View | null>(null);
  const close = () => setView(null);

  return <Box sx={{
    containerType: 'inline-size',
    '& .Mui-focusVisible, & a:focus-visible': { outline: '2px solid', outlineColor: 'primary.main', outlineOffset: 2 },
  }}>
    <ButtonBase aria-label="进入 3D 漫游" aria-haspopup="dialog" onClick={() => setView('walk')}
      sx={{
        display: 'block', width: '100%', borderRadius: 1.5, overflow: 'hidden', bgcolor: '#503b2e',
        '&:hover > span': { bgcolor: '#36251b' },
      }}>
      <Box component="img" src={asset('aerial.webp')} alt="暖居全屋鸟瞰，左侧为厨房，中间是客餐厅，右侧是卧室与书房"
        width={1800} height={1000} sx={{ display: 'block', width: '100%', height: 'auto' }} />
      <Box component="span" sx={{
        position: 'absolute', right: '3%', bottom: '5%', display: 'inline-flex', alignItems: 'center',
        justifyContent: 'center', gap: 0.75, minHeight: 46, px: 2.5, borderRadius: 6,
        color: '#fffaf3', bgcolor: '#503b2e', fontSize: 16, fontWeight: 650,
        '@container (max-width: 520px)': { position: 'static', width: '100%', borderRadius: 0 },
      }}>
        <PlayArrowRounded />进入 3D 漫游
      </Box>
    </ButtonBase>

    <Stack direction="row" alignItems="center" flexWrap="wrap" columnGap={1.5} sx={{
      mt: 1, '& a, & button': { minHeight: 44, whiteSpace: 'nowrap' },
      '@container (max-width: 480px)': { display: 'grid', gridTemplateColumns: 'repeat(2, 1fr)', columnGap: 0 },
    }}>
      {views.map(({ id, title, Icon }) =>
        <Button key={id} startIcon={<Icon />} aria-haspopup="dialog" onClick={() => setView(id)}>{title}</Button>
      )}
      <Link href={tour + '#walk'} target="_blank" rel="noopener" variant="body2" underline="hover"
        sx={{ display: 'inline-flex', alignItems: 'center', justifyContent: 'center', gap: 0.75, ml: 'auto',
          '@container (max-width: 480px)': { ml: 0 } }}>
        独立打开<OpenInNewRounded fontSize="inherit" />
      </Link>
    </Stack>

    <Stack direction="row" flexWrap="wrap" alignItems="baseline" justifyContent="space-between" columnGap={1}
      sx={{ mt: 1, mb: 1.5, pt: 2, borderTop: 1, borderColor: 'divider' }}>
      <Typography fontWeight={650}>快速到达</Typography>
      <Typography variant="caption" color="text.secondary">漫游文件约 19 MB，点击后加载</Typography>
    </Stack>
    <Box sx={{
      display: 'grid', gridTemplateColumns: 'repeat(3, minmax(0, 1fr))', gap: 1.5,
      '@container (max-width: 420px)': { gridTemplateColumns: '1fr', gap: 1 },
    }}>
      {rooms.map(({ id, title, alt }) =>
        <ButtonBase key={id} aria-label={title} aria-haspopup="dialog" onClick={() => setView(id)}
          sx={{
            flexDirection: 'column', alignItems: 'stretch', borderRadius: 1, overflow: 'hidden',
            bgcolor: 'action.hover', '&:hover': { color: 'primary.main', bgcolor: 'action.selected' },
            '@container (max-width: 420px)': { flexDirection: 'row' },
          }}>
          <Box component="img" src={asset(id + '.webp')} alt={alt} sx={{
            display: 'block', width: '100%', aspectRatio: '3 / 2', objectFit: 'cover',
            '@container (max-width: 420px)': { width: '38%' },
          }} />
          <Stack component="span" direction="row" alignItems="center" justifyContent="space-between"
            sx={{ flex: 1, px: 1.5, py: 1.25, fontSize: 14, fontWeight: 600 }}>
            {title}<ArrowForwardRounded sx={{ fontSize: 17 }} />
          </Stack>
        </ButtonBase>
      )}
    </Box>

    {view && <Dialog fullScreen open onClose={close} aria-label="暖居全屋 3D 漫游" transitionDuration={0}
      slotProps={{ paper: { sx: { bgcolor: '#efeee9', color: '#503b2e' } } }}>
      <Box component="iframe" title="暖居三维场景" src={tour + '#' + view}
        sandbox="allow-scripts allow-pointer-lock" allowFullScreen
        onLoad={(event) => event.currentTarget.contentWindow?.focus()}
        sx={{ display: 'block', width: '100%', flex: 1, minHeight: 0, border: 0 }} />
      <Stack direction="row" alignItems="center" justifyContent="space-between"
        sx={{ borderTop: '1px solid #503b2e24', px: { xs: 1.5, sm: 3 }, pb: 'env(safe-area-inset-bottom)' }}>
        <Typography variant="body2" fontWeight={600}>暖居 · 134㎡</Typography>
        <Button color="inherit" startIcon={<ArrowBackRounded />} onClick={close} sx={{ minHeight: 44 }}>
          返回文档
        </Button>
      </Stack>
    </Dialog>}
  </Box>;
}
