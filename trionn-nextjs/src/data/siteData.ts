import rawData from "./siteData.json";

export interface ProjectTab {
  id: string;
  label: string;
  content: string;
}

export interface ProjectContentBlock {
  image: string;
  layout: "single" | "grid";
}

export interface ProjectItem {
  visibleInHome: boolean;
  pos?: string;
  size?: string;
  title: string;
  subTitle: string;
  year: string;
  image: string;
  mobileImage?: string;
  category: string[];
  slug: string;
  tabs: ProjectTab[];
  buttonText?: string;
  buttonUrl?: string;
  content: ProjectContentBlock[];
}

export interface ServiceItem {
  title: string;
  description: string;
  subText: string;
  imgUrl: string;
  mobileImgUrl: string;
  capabilities: { capabilitiesItem: string }[];
}

export interface TestimonialItem {
  companyName: string;
  quoteMessage: string;
  clientImage: string;
  clientName: string;
  clientDeg: string;
  videoURL?: string;
}

export interface StepItem {
  id: number;
  title?: string;
  content: string;
}

export interface FaqItem {
  title: string;
  content: {
    heading: string;
    items: string[];
  }[];
}

export interface MenuItem {
  title: string;
  url: string;
}

export interface SocialItem {
  title: string;
  url: string;
}

export interface EnquiryItem {
  label: string;
  title: string;
  url: string;
}

export interface PartnerLogo {
  logo: string;
  widthClass: string;
}

export const HowWorkData: StepItem[] = rawData.HowWorkData;
export const ServicesListData: ServiceItem[] = rawData.ServicesListData;
export const TestimonialsData: TestimonialItem[] = rawData.TestimonialsData;
export const WeNotData: StepItem[] = rawData.WeNotData;
export const bookACallUrl: string = rawData.bookACallUrl;
export const budgetOptions: string[] = rawData.budgetOptions;
export const enquiry: EnquiryItem[] = rawData.enquiry;
export const faqData: FaqItem[] = rawData.faqData;
export const menu: MenuItem[] = rawData.menu;
export const partnersLogo: PartnerLogo[] = rawData.partnersLogo;
export const projects: ProjectItem[] = rawData.projects as ProjectItem[];
export const serviceOptions: string[] = rawData.serviceOptions;
export const social: SocialItem[] = rawData.social;
