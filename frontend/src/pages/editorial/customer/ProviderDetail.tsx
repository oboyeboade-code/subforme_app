import { useParams, Link } from "react-router-dom";
import useSWR from "swr";
import { ArrowLeft, Store, Mail, Phone, MapPin, Clock, ShoppingBag, Pin } from "lucide-react";
import { vendorBusinessApi } from "@/lib/api/vendorBusiness.api";
import { cartApi } from "@/lib/api/cart.api";
import { wishlistApi } from "@/lib/api/wishlist.api";
import { toast } from "@/hooks/use-toast";
import { useState } from "react";

const EdProviderDetail = () => {
  const { id } = useParams<{ id: string }>();
  const [addingCartId, setAddingCartId] = useState<string | null>(null);
  const [pinningId, setPinningId] = useState<string | null>(null);

  const { data, error, isLoading } = useSWR(
    id ? `editorial/provider/${id}` : null,
    async () => {
      const res = await vendorBusinessApi.getPublicVendor(id!);
      return res.data;
    }
  );

  const handleAddToCart = async (serviceId: string) => {
    try {
      setAddingCartId(serviceId);
      await cartApi.addToCart(serviceId, 1);
      toast({
        title: "Added to tote",
        description: "Item placed into your shopping tote.",
      });
    } catch {
      toast({
        title: "Dispatch error",
        description: "Could not add service to tote.",
        variant: "destructive",
      });
    } finally {
      setAddingCartId(null);
    }
  };

  const handleTogglePin = async (serviceId: string) => {
    try {
      setPinningId(serviceId);
      await wishlistApi.addToWishlist(serviceId);
      toast({
        title: "Pinned to dispatch",
        description: "Service recorded in your pins.",
      });
    } catch {
      toast({
        title: "Dispatch error",
        description: "Could not pin item.",
        variant: "destructive",
      });
    } finally {
      setPinningId(null);
    }
  };

  if (isLoading) {
    return (
      <div className="max-w-5xl mx-auto px-4 py-12 space-y-6">
        <div className="h-4 w-28 bg-ink/20 font-mono text-xs animate-pulse" />
        <div className="border-4 border-ink p-8 bg-paper-deep/30 space-y-4 animate-pulse">
          <div className="h-10 w-2/3 bg-ink/15" />
          <div className="h-4 w-1/2 bg-ink/10" />
        </div>
      </div>
    );
  }

  if (error || !data?.vendor) {
    return (
      <div className="max-w-xl mx-auto px-4 py-20 text-center space-y-6 border-4 border-ink p-8 bg-paper my-10">
        <Store className="w-10 h-10 mx-auto text-ink" />
        <h2 className="font-editorial-display text-3xl font-bold tracking-tight">
          PROVIDER UNLISTED
        </h2>
        <p className="font-editorial-serif text-sm text-ink/70">
          This enterprise is currently inactive or cannot be found in the current dispatch catalog.
        </p>
        <Link
          to="/editorial/app"
          className="inline-flex items-center px-4 py-2 border-2 border-ink text-xs font-mono uppercase tracking-widest hover:bg-ink hover:text-paper transition-colors"
        >
          <ArrowLeft className="w-3.5 h-3.5 mr-2" /> Return to catalog
        </Link>
      </div>
    );
  }

  const { vendor, services } = data;

  return (
    <div className="max-w-5xl mx-auto px-4 py-10 space-y-10">
      <div>
        <Link
          to="/editorial/app"
          className="inline-flex items-center text-xs font-mono uppercase tracking-widest text-ink hover:underline decoration-2 underline-offset-4"
        >
          <ArrowLeft className="w-3.5 h-3.5 mr-2" /> Back to Dispatch
        </Link>
      </div>

      {/* Hero Header */}
      <section className="border-4 border-ink p-6 md:p-10 bg-paper shadow-[8px_8px_0px_0px_rgba(0,0,0,1)] space-y-6">
        <div className="flex flex-col md:flex-row md:items-center justify-between gap-6 pb-6 border-b-2 border-ink">
          <div>
            <span className="font-mono text-[11px] uppercase tracking-[0.25em] text-ink/60 block mb-1">
              PROVED PARTNER · {vendor.category}
            </span>
            <h1 className="font-editorial-display text-3xl md:text-5xl font-extrabold uppercase tracking-tight">
              {vendor.businessName}
            </h1>
          </div>
          {vendor.logoUrl && (
            <img
              src={vendor.logoUrl}
              alt={vendor.businessName}
              className="w-20 h-20 border-2 border-ink object-cover"
            />
          )}
        </div>

        <p className="font-editorial-serif text-base md:text-lg text-ink/80 leading-relaxed max-w-3xl">
          {vendor.description || "Official service partner servicing the Subforme network."}
        </p>

        <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-4 gap-4 pt-4 border-t-2 border-ink/20 font-mono text-xs uppercase tracking-wider text-ink/75">
          {vendor.address && (
            <div className="flex items-center gap-2">
              <MapPin className="w-3.5 h-3.5 shrink-0" />
              <span className="truncate">{vendor.address}</span>
            </div>
          )}
          {vendor.operatingHours && (
            <div className="flex items-center gap-2">
              <Clock className="w-3.5 h-3.5 shrink-0" />
              <span className="truncate">{vendor.operatingHours}</span>
            </div>
          )}
          {vendor.contactPhone && (
            <div className="flex items-center gap-2">
              <Phone className="w-3.5 h-3.5 shrink-0" />
              <span className="truncate">{vendor.contactPhone}</span>
            </div>
          )}
          {vendor.contactEmail && (
            <div className="flex items-center gap-2">
              <Mail className="w-3.5 h-3.5 shrink-0" />
              <span className="truncate">{vendor.contactEmail}</span>
            </div>
          )}
        </div>
      </section>

      {/* Services List */}
      <section className="space-y-6">
        <div className="flex items-end justify-between border-b-2 border-ink pb-3">
          <div>
            <span className="font-mono text-[10px] uppercase tracking-[0.2em] text-ink/60">
              DISPATCH LISTING
            </span>
            <h2 className="font-editorial-display text-2xl font-bold uppercase tracking-tight">
              REGISTERED SERVICES
            </h2>
          </div>
          <span className="font-mono text-xs text-ink/60">
            [{services.length} AVAILABLE]
          </span>
        </div>

        {services.length === 0 ? (
          <div className="border-2 border-ink p-8 text-center font-mono text-xs text-ink/60">
            NO SERVICES CURRENTLY ACTIVE UNDER THIS PROVIDER.
          </div>
        ) : (
          <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
            {services.map((service) => (
              <article
                key={service._id}
                className="border-3 border-ink p-5 bg-paper flex flex-col justify-between hover:shadow-[4px_4px_0px_0px_rgba(0,0,0,1)] transition-all"
              >
                <div>
                  {service.image && (
                    <div className="aspect-[16/9] w-full overflow-hidden border-2 border-ink mb-4 bg-paper-deep">
                      <img
                        src={service.image}
                        alt={service.name}
                        className="w-full h-full object-cover"
                      />
                    </div>
                  )}
                  <div className="flex items-start justify-between gap-3 mb-2">
                    <h3 className="font-editorial-display text-lg font-bold uppercase leading-tight">
                      {service.name}
                    </h3>
                    <span className="font-mono text-sm font-bold bg-ink text-paper px-2 py-0.5 whitespace-nowrap">
                      ₦{service.priceNaira.toLocaleString()}
                    </span>
                  </div>
                  <p className="font-editorial-serif text-xs text-ink/70 line-clamp-2 mb-4">
                    {service.description || "No catalog summary supplied."}
                  </p>
                </div>

                <div className="flex items-center gap-2 pt-3 border-t-2 border-ink/15">
                  <button
                    onClick={() => handleAddToCart(service._id)}
                    disabled={addingCartId === service._id}
                    className="flex-1 inline-flex items-center justify-center gap-1.5 px-3 py-2 border-2 border-ink bg-ink text-paper text-xs font-mono uppercase tracking-wider hover:bg-paper hover:text-ink transition-colors disabled:opacity-50"
                  >
                    <ShoppingBag className="w-3.5 h-3.5" />
                    Add to Tote
                  </button>
                  <button
                    onClick={() => handleTogglePin(service._id)}
                    disabled={pinningId === service._id}
                    className="p-2 border-2 border-ink hover:bg-ink hover:text-paper transition-colors disabled:opacity-50"
                    aria-label="Pin service"
                  >
                    <Pin className="w-3.5 h-3.5" />
                  </button>
                  <Link
                    to={`/editorial/app/readmore/${service._id}`}
                    className="px-3 py-2 border-2 border-ink text-xs font-mono uppercase tracking-wider hover:bg-paper-deep transition-colors"
                  >
                    Read
                  </Link>
                </div>
              </article>
            ))}
          </div>
        )}
      </section>
    </div>
  );
};

export default EdProviderDetail;
