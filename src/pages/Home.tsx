import React, { useRef, useState, useEffect } from 'react';
import { Link } from 'react-router-dom';
import { motion, useScroll, useTransform } from 'motion/react';
import { ArrowRight, Play, Pause, Volume2 } from 'lucide-react';

const ParallaxFrame = ({
  src,
  alt,
  yOffset = 32,
  className = '',
}: {
  src: string;
  alt: string;
  yOffset?: number;
  className?: string;
}) => {
  const ref = useRef<HTMLDivElement>(null);
  const { scrollYProgress } = useScroll({ target: ref, offset: ['start end', 'end start'] });
  const y = useTransform(scrollYProgress, [0, 1], [-yOffset, yOffset]);

  return (
    <motion.div ref={ref} style={{ y }} className={`relative overflow-hidden ${className}`}>
      <img src={src} alt={alt} className="w-full h-full object-cover block" loading="lazy" />
    </motion.div>
  );
};

const Marquee = ({ text }: { text: string }) => {
  return (
    <div className="overflow-hidden bg-zinc-950 border-y-2 border-zinc-800 py-4 select-none" aria-hidden="true">
      <div className="animate-marquee">
        <span className="text-5xl md:text-7xl font-black font-heading text-zinc-100 uppercase tracking-tighter whitespace-nowrap pr-12">
          {text}
        </span>
        <span className="text-5xl md:text-7xl font-black font-heading text-zinc-100 uppercase tracking-tighter whitespace-nowrap pr-12">
          {text}
        </span>
      </div>
    </div>
  );
};

const FORMAT_LINKS = [
  { label: '45s Club 7”', to: '/catalogo/45s-club' },
  { label: 'Raps 12”', to: '/catalogo/raps' },
  { label: 'Tape Series', to: '/catalogo/tape-series' },
  { label: 'Beats & MPC', to: '/catalogo/beats' },
];

export const Home = () => {
  // Real interactive MPC sample player
  const sampleAudioRef = useRef<HTMLAudioElement | null>(null);
  const [isSamplePlaying, setIsSamplePlaying] = useState(false);

  useEffect(() => {
    const audio = new Audio('/catalog/sampled_head_preview.mp3');
    audio.preload = 'none';
    const handleEnded = () => setIsSamplePlaying(false);
    audio.addEventListener('ended', handleEnded);
    sampleAudioRef.current = audio;

    return () => {
      audio.pause();
      audio.removeEventListener('ended', handleEnded);
      sampleAudioRef.current = null;
    };
  }, []);

  const toggleSample = () => {
    const audio = sampleAudioRef.current;
    if (!audio) return;
    if (isSamplePlaying) {
      audio.pause();
      setIsSamplePlaying(false);
    } else {
      audio.play().then(() => setIsSamplePlaying(true)).catch(() => setIsSamplePlaying(false));
    }
  };

  return (
    <main className="w-full bg-[#050505] text-white">
      {/* SECTION A: HERO (Stage posture — headline, one line, actions, signature photo all visible above fold) */}
      <section className="relative w-full min-h-[calc(100vh-68px)] flex items-center border-b-2 border-zinc-800 overflow-hidden">
        <div className="absolute inset-0 z-0 bg-black pointer-events-none">
          <img
            src="/home/erick_bw.jpg"
            alt=""
            className="w-full h-full object-cover opacity-25 grayscale"
          />
          <div className="absolute inset-0 bg-gradient-to-t from-[#050505] via-black/40 to-[#050505]/70" />
        </div>

        <div className="relative z-10 w-full max-w-[1440px] mx-auto px-4 md:px-8 py-12 lg:py-16 grid grid-cols-1 lg:grid-cols-12 gap-10 lg:gap-12 items-center">
          {/* Left: Headline, single line, actions */}
          <div className="lg:col-span-7 min-w-0 flex flex-col items-start gap-6">
            <motion.h1
              className="font-heading font-black text-6xl sm:text-8xl lg:text-[7.75rem] leading-[0.86] tracking-tight text-white uppercase break-words min-w-0"
              initial={{ y: 24, opacity: 0 }}
              animate={{ y: 0, opacity: 1 }}
              transition={{ duration: 0.55, ease: [0.16, 1, 0.3, 1] }}
            >
              REMEDY
              <br />
              MUSIC VLC
            </motion.h1>

            <motion.p
              className="font-sans text-base md:text-lg text-zinc-200 max-w-xl leading-relaxed border-l-4 border-[#00F0FF] pl-4"
              initial={{ y: 16, opacity: 0 }}
              animate={{ y: 0, opacity: 1 }}
              transition={{ duration: 0.55, delay: 0.1, ease: [0.16, 1, 0.3, 1] }}
            >
              Sello independiente de vinilos, casetes y beats desde 2020 en Valencia.
            </motion.p>

            <motion.div
              className="flex flex-wrap items-center gap-4 pt-2"
              initial={{ y: 16, opacity: 0 }}
              animate={{ y: 0, opacity: 1 }}
              transition={{ duration: 0.55, delay: 0.18, ease: [0.16, 1, 0.3, 1] }}
            >
              <Link
                to="/catalogo/45s-club"
                className="inline-flex items-center gap-2.5 px-7 py-3.5 bg-[#FFDE00] text-black border-4 border-black font-mono font-black text-sm uppercase tracking-wider shadow-[6px_6px_0_0_#00F0FF] hover:translate-x-0.5 hover:translate-y-0.5 transition-transform"
              >
                Explorar catálogo
                <ArrowRight className="w-4 h-4 stroke-[2.5]" />
              </Link>
              <Link
                to="/pressing"
                className="inline-flex items-center gap-2 px-6 py-3.5 bg-black/80 text-white border-2 border-zinc-600 hover:border-[#00F0FF] hover:text-[#00F0FF] font-mono font-bold text-sm uppercase tracking-wider transition-transform hover:-translate-y-0.5"
              >
                Pressing Plant
              </Link>
            </motion.div>
          </div>

          {/* Right: Signature editorial frame */}
          <motion.div
            className="lg:col-span-5 min-w-0"
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.6, delay: 0.15, ease: [0.16, 1, 0.3, 1] }}
          >
            <div className="relative border-4 border-white bg-zinc-900 shadow-[10px_10px_0_0_#FF0055] overflow-hidden aspect-[4/3]">
              <img
                src="/home/rosvil_erick_agachados.jpg"
                alt="Dj Rosvil y Erick Hervé en sesión de Remedy Music Valencia"
                className="w-full h-full object-cover block"
              />
              <div className="border-t-2 border-white bg-black/90 px-4 py-2.5 flex items-center justify-between font-mono text-xs text-zinc-300">
                <span>Valencia · Independent Label</span>
                <span className="text-[#FFDE00] font-bold">Since 2020</span>
              </div>
            </div>
          </motion.div>
        </div>
      </section>

      {/* SECTION B: DIGGIN' & CULTURE */}
      <section className="w-full py-20 md:py-28 bg-[#050505]">
        <Marquee text="Diggin - Soul - Funk - Hip Hop - Breaks - Cut Up / Dj - Underground Rap - Experimental Jazz //" />

        <div className="max-w-[1440px] mx-auto px-4 md:px-8 mt-16 md:mt-24 grid grid-cols-1 md:grid-cols-12 gap-8 md:gap-10 items-start">
          {/* Left column: Photo + quick catalog access */}
          <div className="md:col-span-7 min-w-0 flex flex-col gap-6">
            <ParallaxFrame
              src="/home/dj_5panel.jpg"
              alt="Sesión de vinilos y scratch en Remedy Music"
              yOffset={28}
              className="w-full aspect-[16/10] border-4 border-white shadow-[8px_8px_0_0_#000]"
            />
            <div className="flex flex-wrap gap-3 pt-2">
              {FORMAT_LINKS.map((item) => (
                <Link
                  key={item.to}
                  to={item.to}
                  className="px-4 py-2.5 bg-zinc-900 border-2 border-zinc-700 hover:border-[#FFDE00] hover:text-[#FFDE00] font-mono text-xs font-bold uppercase transition-transform hover:-translate-y-0.5"
                >
                  {item.label}
                </Link>
              ))}
            </div>
          </div>

          {/* Right column: Staggered crate photo */}
          <div className="md:col-span-5 min-w-0 md:mt-16">
            <ParallaxFrame
              src="/home/diggin_crate.jpg"
              alt="Cajas de vinilos seleccionadas"
              yOffset={-28}
              className="w-full aspect-[4/5] border-4 border-[#00F0FF] shadow-[8px_8px_0_0_#00F0FF]"
            />
          </div>
        </div>
      </section>

      {/* SECTION C: THE SOUND LAB */}
      <section className="w-full bg-[#D6FF00] text-black py-24 md:py-32 border-y-8 border-black">
        <div className="max-w-[1440px] mx-auto px-4 md:px-8 grid grid-cols-1 lg:grid-cols-12 gap-12 items-center">
          <div className="lg:col-span-5 min-w-0 flex flex-col items-start gap-6">
            <h2 className="font-heading font-black text-6xl md:text-8xl leading-[0.88] tracking-tight break-words min-w-0">
              THE
              <br />
              SOUND
              <br />
              LAB.
            </h2>
            <p className="font-display text-2xl md:text-3xl font-bold max-w-md border-l-4 border-black pl-4 uppercase tracking-wide">
              Sampling Culture.
            </p>
            <p className="font-mono text-sm text-zinc-900 max-w-md leading-relaxed">
              Cortes analógicos, platos y Akai MPC. Pulsa el pad para escuchar un adelanto directo del catálogo de beats.
            </p>
          </div>

          <div className="lg:col-span-7 min-w-0 grid grid-cols-1 sm:grid-cols-2 gap-6 items-stretch">
            {/* Turntables */}
            <div className="border-4 border-black bg-white shadow-[8px_8px_0_0_#000] overflow-hidden aspect-[4/3] sm:aspect-auto sm:min-h-[320px]">
              <img
                src="/home/bodegon_platos.jpg"
                alt="Platos giradiscos y vinilos de Remedy Music"
                className="w-full h-full object-cover block"
                loading="lazy"
              />
            </div>

            {/* Interactive MPC Pad */}
            <button
              type="button"
              onClick={toggleSample}
              aria-pressed={isSamplePlaying}
              className={`group relative border-4 border-black bg-zinc-900 text-white overflow-hidden aspect-[4/3] sm:aspect-auto sm:min-h-[320px] text-left cursor-pointer transition-transform ${
                isSamplePlaying
                  ? 'translate-x-1.5 translate-y-1.5 shadow-none'
                  : 'shadow-[10px_10px_0_0_#000] hover:translate-x-0.5 hover:translate-y-0.5'
              }`}
            >
              <img
                src="/home/akai_mpc.jpg"
                alt="Akai MPC en el estudio"
                className="w-full h-full object-cover block opacity-85 group-hover:opacity-100 transition-opacity"
                loading="lazy"
              />
              <div className="absolute inset-x-0 bottom-0 bg-black/90 border-t-2 border-black px-4 py-3 flex items-center justify-between gap-2 font-mono text-xs">
                <span className="flex items-center gap-2 font-bold text-[#00F0FF]">
                  {isSamplePlaying ? (
                    <>
                      <Pause className="w-4 h-4 fill-current shrink-0" />
                      Pausar sample (Sampled Head)
                    </>
                  ) : (
                    <>
                      <Play className="w-4 h-4 fill-current shrink-0" />
                      Reproducir sample MPC
                    </>
                  )}
                </span>
                <Volume2 className={`w-4 h-4 shrink-0 ${isSamplePlaying ? 'text-[#D6FF00]' : 'text-zinc-400'}`} />
              </div>
            </button>
          </div>
        </div>
      </section>

      {/* SECTION D: RAW ENERGY GALLERY */}
      <section className="w-full bg-[#030303] py-24 md:py-32 text-white">
        <div className="max-w-[1440px] mx-auto px-4 md:px-8">
          <div className="flex flex-col md:flex-row md:items-end justify-between gap-4 border-b-2 border-zinc-800 pb-6 mb-12">
            <h2 className="font-heading font-black text-5xl md:text-7xl leading-none text-white uppercase tracking-tight">
              Raw Energy
            </h2>
            <Link
              to="/bios"
              className="inline-flex items-center gap-2 font-mono text-xs font-bold uppercase text-[#FFDE00] hover:text-[#00F0FF] transition-transform hover:translate-x-1 self-start md:self-auto"
            >
              Conocer al roster
              <ArrowRight className="w-4 h-4" />
            </Link>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-12 gap-6">
            <div className="lg:col-span-5 min-w-0 border-2 border-zinc-700 bg-zinc-900 overflow-hidden aspect-[4/3]">
              <img
                src="/home/erick_multitud.jpg"
                alt="Erick Hervé en directo frente al público"
                className="w-full h-full object-cover block hover:scale-105 transition-transform duration-300"
                loading="lazy"
              />
            </div>

            <div className="lg:col-span-7 min-w-0 border-2 border-[#FF0055] bg-zinc-900 overflow-hidden aspect-[4/3] lg:aspect-[16/10]">
              <img
                src="/home/rosvil_platos.jpg"
                alt="Dj Rosvil en directo con los platos"
                className="w-full h-full object-cover block hover:scale-105 transition-transform duration-300"
                loading="lazy"
              />
            </div>

            <div className="lg:col-span-4 min-w-0 border-2 border-[#00ff2a] bg-zinc-900 overflow-hidden aspect-[4/3]">
              <img
                src="/home/erick_luces_verdes.jpg"
                alt="Directo nocturno con iluminación verde"
                className="w-full h-full object-cover block hover:scale-105 transition-transform duration-300"
                loading="lazy"
              />
            </div>

            <div className="lg:col-span-8 min-w-0 border-2 border-zinc-600 bg-zinc-900 overflow-hidden aspect-[4/3] lg:aspect-[16/9]">
              <img
                src="/home/muro_graffitis.jpg"
                alt="Mural de graffiti y cultura hip hop"
                className="w-full h-full object-cover block hover:scale-105 transition-transform duration-300"
                loading="lazy"
              />
            </div>
          </div>
        </div>
      </section>
    </main>
  );
};
