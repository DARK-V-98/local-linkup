import { useLang } from "@/lib/lang";
import { usePlatformSettings } from "@/hooks/usePlatformSettings";
export default function WhatsAppButton() {
  const { tr } = useLang();
  const {supportHref,supportPhone,supportEmail}=usePlatformSettings();
  return (
    <a
      href={supportHref}
      target="_blank"
      rel="noopener noreferrer"
      aria-label="Chat with Needlyy on WhatsApp"
      className="fixed bottom-24 right-5 md:bottom-8 md:right-8 z-50 flex items-center gap-2.5 bg-[#25D366] text-white pl-4 pr-5 py-3 rounded-full shadow-lg hover:bg-[#20ba5a] hover:scale-105 transition-all group"
    >
      <i className="fab fa-whatsapp text-2xl" />
      <span className="text-sm font-bold hidden sm:block">{tr("Need Help?")}</span>
    </a>
  );
}
