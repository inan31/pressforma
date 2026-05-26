interface BlogHeroSectionProps {
  category: string;
  title: string;
  subtitle?: string;
  filterTags?: string[];
}

const BlogHeroSection = ({ category, title, subtitle, filterTags }: BlogHeroSectionProps) => {
  return (
    <div className="relative bg-gradient-to-br from-[hsl(220,65%,20%)] via-[hsl(220,60%,25%)] to-[hsl(230,55%,30%)] rounded-xl sm:rounded-2xl px-4 sm:px-6 lg:px-8 py-5 sm:py-6 lg:py-7 mb-6 overflow-hidden shadow-xl">
      {/* Decorative circles */}
      <div className="absolute -top-10 -right-10 w-64 h-64 bg-[hsl(185,70%,45%)]/10 rounded-full blur-3xl" />
      <div className="absolute -bottom-10 -left-10 w-48 h-48 bg-[hsl(200,60%,50%)]/10 rounded-full blur-2xl" />
      {/* Grid pattern overlay */}
      <div className="absolute inset-0 opacity-5" style={{ backgroundImage: 'radial-gradient(circle, white 1px, transparent 1px)', backgroundSize: '24px 24px' }} />

      <div className="relative z-10 text-center">
        <h1 className="text-xl sm:text-2xl md:text-3xl lg:text-4xl font-bold text-white leading-tight mb-2 drop-shadow-lg">{title}</h1>
        {subtitle && <p className="text-sm sm:text-base md:text-lg text-white/85 leading-relaxed max-w-3xl mx-auto">{subtitle}</p>}
        {filterTags && filterTags.length > 0 && (
          <div className="flex flex-wrap gap-2 mt-3 justify-center">
            {filterTags.map((tag, i) => (
              <span key={i} className="bg-teal-500/80 hover:bg-teal-500 text-white text-xs sm:text-sm font-semibold px-3 py-1 rounded-full transition-colors">
                {tag}
              </span>
            ))}
          </div>
        )}
      </div>
    </div>
  );
};

export default BlogHeroSection;
