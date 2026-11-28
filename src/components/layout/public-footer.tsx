import Link from "next/link";
import { ShieldAlert, Mail, MapPin, Clock } from "lucide-react";
import { BrandLogo } from "@/components/layout/brand-logo";

export interface PublicSupportConfig {
  supportOfficeName: string;
  supportOfficeLocation: string;
  supportContactEmail: string;
  supportHours: string;
  emergencyNotice: string;
  emergencyContactLabel: string;
}

export function PublicFooter({ config }: { config: PublicSupportConfig }) {
  return (
    <footer className="border-t border-[#D7E1EF] bg-white">
      <div className="mc-container py-12">
        <div className="grid gap-8 md:grid-cols-2 lg:grid-cols-4">
          <div className="space-y-3">
            <BrandLogo href="/" />
            <p className="text-sm leading-relaxed text-[#62738C]">
              Confidential university psychological counseling, appointment scheduling, and
              anonymous student guidance designed for the East West University community.
            </p>
          </div>

          <div>
            <h3 className="text-sm font-semibold text-[#173D78]">Navigation</h3>
            <ul className="mt-3 space-y-2 text-sm text-[#62738C]">
              <li>
                <Link href="/" className="hover:text-[#2457A6]">
                  Home
                </Link>
              </li>
              <li>
                <Link href="/about" className="hover:text-[#2457A6]">
                  About MindCare
                </Link>
              </li>
              <li>
                <Link href="/services" className="hover:text-[#2457A6]">
                  Counseling Services
                </Link>
              </li>
              <li>
                <Link href="/counselors" className="hover:text-[#2457A6]">
                  Our Counselors
                </Link>
              </li>
              <li>
                <Link href="/contact" className="hover:text-[#2457A6]">
                  Contact &amp; Support
                </Link>
              </li>
            </ul>
          </div>

          <div>
            <h3 className="text-sm font-semibold text-[#173D78]">Student Access</h3>
            <ul className="mt-3 space-y-2 text-sm text-[#62738C]">
              <li>
                <Link href="/register" className="hover:text-[#2457A6]">
                  Student Registration
                </Link>
              </li>
              <li>
                <Link href="/login" className="hover:text-[#2457A6]">
                  Portal Login
                </Link>
              </li>
              <li>
                <Link href="/student/book" className="hover:text-[#2457A6]">
                  Book an Appointment
                </Link>
              </li>
              <li>
                <Link href="/student/anonymous" className="hover:text-[#2457A6]">
                  Anonymous Request Privacy
                </Link>
              </li>
              <li>
                <Link href="/privacy" className="hover:text-[#2457A6]">
                  Confidentiality &amp; Privacy Model
                </Link>
              </li>
            </ul>
          </div>

          <div>
            <h3 className="text-sm font-semibold text-[#173D78]">Campus Support Office</h3>
            <ul className="mt-3 space-y-2.5 text-sm text-[#62738C]">
              <li className="flex items-start gap-2">
                <MapPin className="mt-0.5 h-4 w-4 shrink-0 text-[#2457A6]" />
                <span>
                  {config.supportOfficeName} — {config.supportOfficeLocation}
                </span>
              </li>
              <li className="flex items-start gap-2">
                <Mail className="mt-0.5 h-4 w-4 shrink-0 text-[#2457A6]" />
                <span>{config.supportContactEmail}</span>
              </li>
              <li className="flex items-start gap-2">
                <Clock className="mt-0.5 h-4 w-4 shrink-0 text-[#2457A6]" />
                <span>{config.supportHours}</span>
              </li>
            </ul>
          </div>
        </div>

        <div className="mt-10 rounded-[12px] border border-[#D7E1EF] bg-[#F4F7FC] p-4">
          <div className="flex items-start gap-3">
            <ShieldAlert className="mt-0.5 h-5 w-5 shrink-0 text-[#173D78]" />
            <div className="space-y-1 text-xs leading-relaxed text-[#263449]">
              <p className="font-semibold text-[#173D78]">
                Emergency Support &amp; Scope Notice — {config.emergencyContactLabel}
              </p>
              <p className="text-[#62738C]">{config.emergencyNotice}</p>
            </div>
          </div>
        </div>

        <div className="mt-6 flex flex-col items-start justify-between gap-2 border-t border-[#D7E1EF] pt-5 text-xs text-[#62738C] sm:flex-row sm:items-center">
          <p>&copy; {new Date().getFullYear()} EWU MindCare. University Psychological Support Platform.</p>
          <p>Contact details and emergency referrals are centrally managed by platform administrators.</p>
        </div>
      </div>
    </footer>
  );
}
