import { type PopulatedVendorBusiness } from "@/lib/api/service.api";
import { Link, useParams, useLocation } from "react-router-dom";
import { useMemo } from "react";
import { motion } from "framer-motion";
import { toast } from "@/hooks/use-toast";
import { ChevronRight, Pin, PinOff, ArrowLeft, Store, Info, Tag, Share2 } from "lucide-react";
import { Card, Pill, Button } from "@/components/modern/UI";
import { cn } from "@/lib/utils";
import useSWR from "swr";
import { serviceApi, wishlistApi, type Service, type IWishlistItem } from "@/lib/api/";

const KEYS = {
  SERVICES: "customer/services", // Unified with main list
  WISHLIST: "customer/wishlist",
} as const;

const SWR_OPTS = { revalidateOnFocus: false } as const;

const fetchers = {
  [KEYS.SERVICES]: () => serviceApi.listServices().then((res) => res.data.services),
  [KEYS.WISHLIST]: (): Promise<IWishlistItem[]> =>
    wishlistApi.getWishlist().then((res) => res.data.wishlist || []),
};

const Skeleton = ({ className = "" }: { className?: string }) => (
  <div className={cn("animate-pulse bg-ink/[0.04] rounded-2xl", className)} />
);

const ReadmoreSkeleton = () => (
  <div className="max-w-5xl mx-auto px-5 md:px-8 py-10 md:py-14">
    <Skeleton className="h-4 w-48 mb-8" />
    <div className="grid grid-cols-1 lg:grid-cols-12 gap-8">
      <div className="lg:col-span-7">
        <Skeleton className="aspect-square w-full rounded-3xl" />
      </div>
      <div className="lg:col-span-5 space-y-6">
        <Skeleton className="h-12 w-3/4" />
        <Skeleton className="h-6 w-1/2" />
        <Skeleton className="h-24 w-full" />
        <Skeleton className="h-14 w-full rounded-full" />
      </div>
    </div>
  </div>
);

const Readmore = () => {
  const { id } = useParams<{ id: string }>();
  const location = useLocation();
  const stateService = location.state?.service as Service | undefined;

  const {
    data: services = [],
    error: servicesError,
    isLoading: servicesLoading,
  } = useSWR<Service[]>(KEYS.SERVICES, fetchers[KEYS.SERVICES], {
    ...SWR_OPTS,
    revalidateOnMount: !stateService,
  });

  const { data: wishlist = [], mutate: mutateWishlist } = useSWR<IWishlistItem[]>(
    KEYS.WISHLIST,
    fetchers[KEYS.WISHLIST],
    SWR_OPTS,
  );

  const service = useMemo(
    () => stateService || services.find((s) => s._id === id),
    [stateService, services, id],
  );

  const wishlistSet = useMemo(() => new Set(wishlist.map((w) => w.id)), [wishlist]);
  const isInWishlist = service ? wishlistSet.has(service._id) : false;

  const handleWishlistToggle = async () => {
    if (!service) return;
    const prev = wishlist;
    const next = isInWishlist
      ? wishlist.filter((w) => w.id !== service._id)
      : [...wishlist, { id: service._id } as IWishlistItem];

    mutateWishlist(next, false);
    try {
      if (isInWishlist) {
        await wishlistApi.removeFromWishlist(service._id);
        toast({ title: "Removed from wishlist" });
      } else {
        await wishlistApi.addToWishlist(service._id);
        toast({ title: "Added to wishlist" });
      }
      mutateWishlist();
    } catch (err: unknown) {
      mutateWishlist(prev, false);
      toast({
        title: "Error",
        description: "Failed to update wishlist",
        variant: "destructive",
      });
    }
  };

  const handleShare = () => {
    if (navigator.share) {
      navigator.share({
        title: service?.name,
        text: service?.description,
        url: window.location.href,
      });
    } else {
      navigator.clipboard.writeText(window.location.href);
      toast({ title: "Link copied to clipboard" });
    }
  };

  if (!stateService && servicesLoading) return <ReadmoreSkeleton />;

  if ((servicesError && !service) || (!servicesLoading && !service)) {
    return (
      <div className="max-w-3xl mx-auto px-5 py-20 text-center">
        <div className="inline-flex items-center justify-center h-20 w-20 rounded-full bg-ink/[0.04] mb-6">
          <Info className="h-10 w-10 text-ink/20" />
        </div>
        <h3 className="font-modern-display text-2xl text-ink mb-2">Service not found</h3>
        <p className="text-ink/50 mb-8">
          This service might have been moved or is no longer available.
        </p>
        <Link to="/app/services">
          <Button variant="ink">
            <ArrowLeft className="h-4 w-4 mr-2" />
            Back to services
          </Button>
        </Link>
      </div>
    );
  }

  const vendor = (
    service!.vendorBusinessId && typeof service!.vendorBusinessId === "object"
      ? service!.vendorBusinessId
      : null
  ) as PopulatedVendorBusiness | null;
  const vendorName = vendor?.businessName || "Unknown Vendor";

  return (
    <div className="max-w-6xl mx-auto px-5 md:px-8 py-10 md:py-16">
      {/* Breadcrumbs */}
      <motion.nav
        initial={{ opacity: 0, y: -8 }}
        animate={{ opacity: 1, y: 0 }}
        className="flex items-center gap-2 mb-10 text-sm font-medium text-ink/40"
      >
        <Link to="/app/services" className="hover:text-ink transition-colors">
          Services
        </Link>
        <ChevronRight className="h-3.5 w-3.5" />
        <span className="text-ink/80">{service!.category}</span>
      </motion.nav>

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-12 lg:gap-16 items-start">
        {/* Left: Sticky Image Section */}
        <motion.div
          initial={{ opacity: 0, x: -20 }}
          animate={{ opacity: 1, x: 0 }}
          className="lg:col-span-7 lg:sticky lg:top-24"
        >
          <div className="relative aspect-square rounded-[2.5rem] overflow-hidden bg-ink/[0.02] border border-ink/5 shadow-2xl shadow-ink/5">
            {service!.image ? (
              <img
                src={service!.image}
                alt={service!.name}
                className="absolute inset-0 h-full w-full object-cover"
              />
            ) : (
              <div className="h-full w-full flex items-center justify-center font-modern-display text-6xl text-ink/10">
                {service!.name.slice(0, 1)}
              </div>
            )}
          </div>
        </motion.div>

        {/* Right: Content & Info */}
        <motion.div
          initial={{ opacity: 0, x: 20 }}
          animate={{ opacity: 1, x: 0 }}
          transition={{ delay: 0.1 }}
          className="lg:col-span-5 flex flex-col"
        >
          <div className="flex-1">
            <div className="flex items-start justify-between gap-4 mb-4">
              <h1 className="font-modern-display text-4xl md:text-5xl leading-[1.1] text-ink">
                {service!.name}
              </h1>
              <div className="flex gap-2">
                <button
                  onClick={handleShare}
                  className="h-12 w-12 rounded-full border border-ink/10 flex items-center justify-center hover:bg-ink/[0.04] transition-colors text-ink/60"
                  aria-label="Share"
                >
                  <Share2 className="h-5 w-5" />
                </button>
                <button
                  onClick={handleWishlistToggle}
                  className={cn(
                    "h-12 w-12 rounded-full flex items-center justify-center transition-all border",
                    isInWishlist
                      ? "bg-red-500 border-red-500 text-white shadow-lg shadow-red-500/20"
                      : "border-ink/10 hover:bg-ink/[0.04] text-ink/60",
                  )}
                >
                  {isInWishlist ? <PinOff className="h-5 w-5" /> : <Pin className="h-5 w-5" />}
                </button>
              </div>
            </div>

            <div className="flex items-center gap-2 text-ink/50 mb-10">
              <Store className="h-4 w-4" />
              <span className="font-medium text-base">
                Provided by <span className="text-ink">{vendorName}</span>
              </span>
            </div>

            <div className="inline-flex flex-col mb-12 p-6 rounded-3xl bg-ink/[0.03] border border-ink/5 w-full">
              <span className="text-[10px] uppercase tracking-[0.2em] font-bold text-ink/30 mb-2">
                Price per unit
              </span>
              <div className="flex items-baseline gap-1">
                <span className="text-5xl font-modern-display text-ink">
                  ₦{service!.priceNaira.toLocaleString()}
                </span>
                <span className="text-ink/40 font-medium text-lg">/ unit</span>
              </div>
            </div>

            <div className="space-y-12">
              <section>
                <h3 className="flex items-center gap-2 text-xs font-bold uppercase tracking-[0.2em] text-ink/20 mb-6">
                  <Info className="h-3.5 w-3.5" />
                  About Service
                </h3>
                <div className="prose prose-ink max-w-none">
                  <p className="text-ink/70 leading-relaxed text-xl font-medium">
                    {service!.description || "No detailed description provided for this service."}
                    Lorem ipsum dolor sit amet consectetur adipisicing elit. Iure quis vel sunt sed
                    ea, nesciunt optio tempora dolorem facilis voluptate corporis eveniet iusto
                    quisquam repellat harum, aspernatur adipisci veritatis! Voluptatem vero omnis
                    velit modi sed cumque! Mollitia accusamus doloribus id sit tempore dignissimos
                    at debitis necessitatibus, earum nulla modi adipisci et delectus consequatur
                    libero aspernatur, sunt dicta quos tenetur voluptas corporis veniam aliquid.
                    Quasi necessitatibus quas fuga natus temporibus eum molestiae doloremque, error
                    nesciunt asperiores tempore architecto pariatur ipsum, quisquam earum hic ad
                    iure saepe eius. Sunt, voluptatibus debitis exercitationem, recusandae delectus
                    neque vitae quia dolorum harum ut nostrum, fugiat maiores quibusdam voluptates
                    distinctio nemo consectetur illum perferendis sapiente architecto. Iusto nostrum
                    soluta qui, unde enim magni in deserunt aspernatur sequi cum doloremque beatae
                    libero animi reprehenderit placeat fuga quod iste id assumenda cupiditate
                    temporibus distinctio sit ipsam inventore? Possimus labore sit sapiente
                    cupiditate mollitia, laboriosam quam pariatur facilis quae minima, praesentium,
                    deserunt similique nemo et quasi fugit adipisci vero veniam obcaecati maxime
                    excepturi necessitatibus placeat. Perspiciatis et vero nisi voluptatem, non ea
                    cumque sequi assumenda officia a qui voluptate iure, blanditiis quos sunt. Modi
                    architecto ad doloremque tenetur ipsum. Ipsa amet iure sed eos laboriosam error
                    magni, perferendis dolorum ipsum facere exercitationem neque. Incidunt omnis vel
                    velit! Fugit, sed cumque labore magnam temporibus corrupti deserunt qui ab
                    cupiditate voluptates doloribus, amet veritatis neque dolorum quam quos
                    explicabo? At provident, eius a dolore error distinctio! Id illum quod aut esse
                    ea cum quibusdam. Iste eum praesentium laborum temporibus cum harum nemo veniam,
                    officia porro enim quae impedit nisi assumenda blanditiis fugit sunt deserunt
                    molestiae illo beatae eligendi ab facilis libero doloremque! Veniam et expedita
                    exercitationem porro asperiores obcaecati dolores unde labore quis quod minima
                    earum quas accusamus amet, nobis cupiditate sunt temporibus aliquam eaque
                    aperiam accusantium possimus incidunt? Fugit, officiis fuga cupiditate
                    consectetur mollitia repellat voluptatibus deleniti quasi? Natus quaerat sit
                    quam, optio aut dolores repellat accusantium? Possimus est facere fugit placeat
                    soluta eos eligendi quos tenetur similique! Nihil ut, reiciendis consectetur
                    ipsa totam saepe quos non delectus molestiae assumenda, ratione deleniti
                    corrupti cum. Natus optio nam inventore nihil alias voluptas blanditiis ullam
                    harum illo? Saepe dignissimos ducimus rerum in inventore! Labore nihil molestiae
                    odit impedit doloremque sit unde illum doloribus aperiam quas delectus cumque
                    accusantium vel in atque eveniet est officia facere quod, sed repudiandae fuga
                    pariatur nobis excepturi? Dolorum deleniti, amet pariatur iste minima tempore
                    et. Esse commodi minus magnam quos corrupti, numquam repudiandae nam explicabo
                    voluptas at ex sint omnis. Nostrum ipsam natus, voluptate error blanditiis
                    minima. Error porro ipsum, consectetur at aut necessitatibus enim cupiditate
                    totam aliquid rerum perferendis consequuntur ratione in ipsa. Itaque eum, sit
                    facilis aspernatur quod laudantium mollitia nemo dolore vitae quae neque
                    voluptatibus ipsum, iure eius. In, iste modi? Vel, dolore consectetur? Neque
                    incidunt excepturi illo, temporibus adipisci autem tempora voluptates laudantium
                    eaque consequatur sed facilis fugit atque consectetur quisquam, vitae nemo.
                    Suscipit laborum fuga molestias officiis a quia nobis expedita soluta inventore
                    voluptas libero tempore, quasi repellat non excepturi porro? Quia qui iusto vel
                    exercitationem corporis aliquam, asperiores ducimus aperiam laborum sunt
                    voluptate! Maiores doloremque quod distinctio obcaecati debitis dignissimos in
                    quia adipisci neque, nam, ducimus magni aut ut asperiores assumenda iste fugit
                    dolores odit. Ad placeat aut saepe obcaecati blanditiis esse hic ea commodi
                    soluta, ipsum officia animi, a vitae molestias dolorum, perferendis rerum
                    accusantium praesentium! Facere vitae sapiente fugiat? Enim distinctio quae hic
                    repellendus! Praesentium perspiciatis similique perferendis, a sequi,
                    asperiores, eligendi facilis quod consequuntur repellat sed ducimus laudantium
                    tempora ratione explicabo vel illo! Amet consequatur, suscipit dicta fugiat
                    nulla voluptas voluptatem obcaecati repellat perspiciatis, quos consectetur
                    praesentium a ullam! Fugiat esse deserunt repellat consequatur sapiente maiores
                    qui eligendi, eaque corporis in non cupiditate deleniti facilis velit quaerat
                    minus nesciunt, iure aliquam sunt! Voluptatibus hic numquam dolores illum
                    corporis dolor perferendis iste repellat inventore dolorem. Architecto eius
                    aperiam ipsum nam et. Excepturi voluptates sed quidem, corporis laboriosam
                    molestiae ipsa alias a adipisci. Neque officiis fugit repudiandae magni
                    sapiente, voluptatibus ducimus totam iure eligendi libero blanditiis minus nulla
                    eum consequatur eius nesciunt, fuga a? Qui, rerum doloribus odit veniam cum
                    libero enim ducimus placeat fuga rem architecto necessitatibus aperiam natus
                    itaque. Amet corrupti tempore aspernatur dolorum voluptatibus praesentium unde
                    quae est, atque commodi, molestias, quasi minus voluptates neque error sapiente
                    saepe consequuntur libero! Dolores fugit earum deserunt a consectetur laborum
                    ipsa modi delectus. Delectus tempore doloremque architecto necessitatibus hic
                    inventore consequatur, modi repudiandae maxime nam alias quam minima minus
                    incidunt consequuntur, voluptas ad, aspernatur optio voluptatem? Quas eum fuga,
                    commodi facilis placeat blanditiis ab rem culpa ullam maxime a architecto magni.
                    Aliquid alias optio provident tempora laboriosam necessitatibus iure magni illo
                    non cupiditate quisquam pariatur amet ad reiciendis, odit iste saepe. Optio cum
                    fuga porro nihil quo voluptatem omnis sequi doloremque, in sed voluptatum,
                    possimus esse nesciunt ab inventore animi iure. Exercitationem impedit
                    obcaecati, odio ea debitis nam, nesciunt deleniti quo, illo sit nemo doloremque
                    qui perspiciatis harum velit? Rerum perspiciatis, ullam error, maxime sequi sed
                    at reiciendis saepe amet numquam, eveniet qui neque voluptatum earum? Incidunt
                    voluptates libero aperiam autem voluptatem ea consequatur debitis ab quo atque
                    reiciendis enim maxime necessitatibus, temporibus neque deserunt iure commodi
                    tempore officia dolores quos cumque, quasi ullam? Facilis est doloremque veniam
                    libero labore nam facere, ullam commodi dolores, molestiae, quisquam minima!
                    Consequuntur blanditiis possimus ducimus voluptates nesciunt animi, veritatis
                    aut sequi reprehenderit similique numquam quam asperiores aperiam aliquam
                    adipisci cumque. Sapiente sint porro quam dolores in veniam pariatur ducimus,
                    reprehenderit eos vero architecto! Culpa, delectus blanditiis accusantium
                    laudantium reiciendis saepe explicabo dolores quisquam, repellat, a quis vero
                    placeat ipsam nobis iure? Dicta dolores delectus facilis nesciunt vero ad unde
                    ipsum, sapiente sunt magnam totam quasi earum quod, doloremque pariatur ea,
                    harum veritatis laboriosam ab commodi nostrum. Quaerat reiciendis temporibus
                    dolor impedit ipsa unde ad voluptatibus excepturi, odit quisquam necessitatibus
                    doloribus, quo, ea ut expedita deleniti consequatur nisi perspiciatis deserunt
                    maiores! Consequatur alias quasi commodi nihil sunt, ipsam fuga ex quo sequi
                    praesentium unde quas consectetur sint exercitationem inventore aut perferendis
                    provident sed eligendi?
                  </p>
                </div>
              </section>

              {vendor?.description && (
                <section className="p-8 rounded-[2rem] bg-ink/[0.02] border border-ink/5">
                  <h3 className="text-xs font-bold uppercase tracking-[0.2em] text-ink/20 mb-4">
                    Vendor Background
                  </h3>
                  <p className="text-ink/60 text-base leading-relaxed">{vendor.description}</p>
                </section>
              )}
            </div>
          </div>

          {/* Bottom Action: Return to Purchase */}
          <div className="mt-16 pt-10 border-t border-ink/5">
            <Link to="/app/services">
              <Button
                variant="primary"
                size="lg"
                fullWidth
                className="rounded-2xl py-8 text-xl shadow-2xl shadow-print-red/20"
              >
                <Tag className="h-6 w-6 mr-3" />
                View Purchase Options
              </Button>
            </Link>
            <p className="text-center text-ink/30 text-sm mt-6 font-medium">
              Click to return to the services list and add to cart
            </p>
          </div>
        </motion.div>
      </div>
    </div>
  );
};

export default Readmore;
