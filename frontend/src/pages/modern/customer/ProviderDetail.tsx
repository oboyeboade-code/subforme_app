import { useParams, Link } from "react-router-dom";
import useSWR from "swr";
import { motion } from "framer-motion";
import { ArrowLeft, Store, Mail, Phone, MapPin, Clock, ShoppingBag, Pin } from "lucide-react";
import { Card, Pill, Button } from "@/components/modern/UI";
import { vendorBusinessApi } from "@/lib/api/vendorBusiness.api";
import { cartApi } from "@/lib/api/cart.api";
import { wishlistApi } from "@/lib/api/wishlist.api";
import { toast } from "@/hooks/use-toast";
import { useState } from "react";

const ProviderDetail = () => {
  const { id } = useParams<{ id: string }>();
  const [addingCartId, setAddingCartId] = useState<string | null>(null);
  const [pinningId, setPinningId] = useState<string | null>(null);

  const { data, error, isLoading } = useSWR(
    id ? `customer/provider/${id}` : null,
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
        title: "Added to cart",
        description: "Service has been added to your bag.",
      });
    } catch {
      toast({
        title: "Error",
        description: "Failed to add service to cart.",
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
        title: "Pinned",
        description: "Service added to your pinned items.",
      });
    } catch {
      toast({
        title: "Error",
        description: "Failed to update pinned state.",
        variant: "destructive",
      });
    } finally {
      setPinningId(null);
    }
  };

  if (isLoading) {
    return (
      <div className="max-w-6xl mx-auto px-4 py-10 space-y-6 animate-pulse">
        <div className="h-6 w-32 bg-ink/10 rounded-full" />
        <div className="h-44 bg-ink/5 rounded-3xl" />
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
          <div className="h-64 bg-ink/5 rounded-2xl" />
          <div className="h-64 bg-ink/5 rounded-2xl" />
          <div className="h-64 bg-ink/5 rounded-2xl" />
        </div>
      </div>
    );
  }

  if (error || !data?.vendor) {
    return (
      <div className="max-w-xl mx-auto px-4 py-20 text-center space-y-4">
        <Store className="w-12 h-12 mx-auto text-ink/40" />
        <h2 className="text-2xl font-bold">Provider Not Found</h2>
        <p className="text-sm text-ink/60">
          This service provider is either inactive or does not exist.
        </p>
        <Link to="/app">
          <Button variant="outline" className="mt-4">
            <ArrowLeft className="w-4 h-4 mr-2" /> Back to Home
          </Button>
        </Link>
      </div>
    );
  }

  const { vendor, services } = data;

  return (
    <div className="max-w-6xl mx-auto px-4 py-8 space-y-8">
      <div>
        <Link
          to="/app"
          className="inline-flex items-center text-xs font-mono uppercase tracking-wider text-ink/60 hover:text-ink transition-colors mb-4"
        >
          <ArrowLeft className="w-3.5 h-3.5 mr-1" /> Back to explore
        </Link>
      </div>

      {/* Provider Hero */}
      <Card className="p-6 md:p-8 rounded-[28px] border border-ink/10 bg-paper-deep/40 backdrop-blur-sm space-y-6">
        <div className="flex flex-col md:flex-row items-start md:items-center justify-between gap-6">
          <div className="flex items-center gap-4">
            {vendor.logoUrl ? (
              <img
                src={vendor.logoUrl}
                alt={vendor.businessName}
                className="w-16 h-16 rounded-2xl object-cover border border-ink/10"
              />
            ) : (
              <div className="w-16 h-16 rounded-2xl bg-ink/5 flex items-center justify-center border border-ink/10">
                <Store className="w-8 h-8 text-ink/50" />
              </div>
            )}
            <div>
              <div className="flex items-center gap-2">
                <h1 className="text-2xl md:text-3xl font-bold tracking-tight">
                  {vendor.businessName}
                </h1>
                <Pill tone="ink" className="capitalize text-xs">
                  {vendor.category}
                </Pill>
              </div>
              <p className="text-sm text-ink/60 mt-1 max-w-2xl">
                {vendor.description || "Trusted service partner on Subforme."}
              </p>
            </div>
          </div>
        </div>

        {/* Contact info metadata */}
        <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-4 gap-3 pt-4 border-t border-ink/10 text-xs text-ink/70">
          {vendor.address && (
            <div className="flex items-center gap-2">
              <MapPin className="w-3.5 h-3.5 text-ink/40 shrink-0" />
              <span className="truncate">{vendor.address}</span>
            </div>
          )}
          {vendor.operatingHours && (
            <div className="flex items-center gap-2">
              <Clock className="w-3.5 h-3.5 text-ink/40 shrink-0" />
              <span className="truncate">{vendor.operatingHours}</span>
            </div>
          )}
          {vendor.contactPhone && (
            <div className="flex items-center gap-2">
              <Phone className="w-3.5 h-3.5 text-ink/40 shrink-0" />
              <span className="truncate">{vendor.contactPhone}</span>
            </div>
          )}
          {vendor.contactEmail && (
            <div className="flex items-center gap-2">
              <Mail className="w-3.5 h-3.5 text-ink/40 shrink-0" />
              <span className="truncate">{vendor.contactEmail}</span>
            </div>
          )}
        </div>
      </Card>

      {/* Services section */}
      <div className="space-y-4">
        <div className="flex items-center justify-between">
          <div>
            <h2 className="text-xl font-bold tracking-tight">Available Services</h2>
            <p className="text-xs text-ink/60">
              Services offered directly by {vendor.businessName}
            </p>
          </div>
          <span className="text-xs font-mono text-ink/50">
            {services.length} {services.length === 1 ? "service" : "services"}
          </span>
        </div>

        {services.length === 0 ? (
          <Card className="p-8 text-center text-sm text-ink/60">
            No active services currently listed for this provider.
          </Card>
        ) : (
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
            {services.map((service) => (
              <motion.div
                key={service._id}
                initial={{ opacity: 0, y: 10 }}
                animate={{ opacity: 1, y: 0 }}
                className="h-full"
              >
                <Card className="h-full flex flex-col justify-between overflow-hidden border border-ink/10 hover:border-ink/20 transition-all rounded-[22px]">
                  <div>
                    {service.image && (
                      <div className="aspect-[16/9] w-full overflow-hidden bg-ink/5">
                        <img
                          src={service.image}
                          alt={service.name}
                          className="w-full h-full object-cover"
                        />
                      </div>
                    )}
                    <div className="p-5 space-y-2">
                      <div className="flex items-start justify-between gap-2">
                        <h3 className="font-semibold text-base leading-snug">
                          {service.name}
                        </h3>
                        <span className="font-mono text-sm font-semibold text-ink whitespace-nowrap">
                          ₦{service.priceNaira.toLocaleString()}
                        </span>
                      </div>
                      <p className="text-xs text-ink/60 line-clamp-2">
                        {service.description || "No description provided."}
                      </p>
                    </div>
                  </div>

                  <div className="p-5 pt-0 flex items-center gap-2">
                    <Button
                      variant="primary"
                      size="sm"
                      className="flex-1 rounded-full text-xs font-medium"
                      onClick={() => handleAddToCart(service._id)}
                      disabled={addingCartId === service._id}
                    >
                      <ShoppingBag className="w-3.5 h-3.5 mr-1.5" />
                      Add to Bag
                    </Button>
                    <Button
                      variant="outline"
                      size="sm"
                      className="rounded-full px-3"
                      onClick={() => handleTogglePin(service._id)}
                      disabled={pinningId === service._id}
                      aria-label="Pin service"
                    >
                      <Pin className="w-3.5 h-3.5" />
                    </Button>
                    <Link to={`/app/readmore/${service._id}`}>
                      <Button variant="ghost" size="sm" className="rounded-full text-xs">
                        Details
                      </Button>
                    </Link>
                  </div>
                </Card>
              </motion.div>
            ))}
          </div>
        )}
      </div>
    </div>
  );
};

export default ProviderDetail;
