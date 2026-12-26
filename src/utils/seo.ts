const DEFAULT_TITLE = 'AD NUTRITION HUB — Authentic Sports Nutrition & Supplements India';
const DEFAULT_DESCRIPTION =
  "AD NUTRITION HUB — India's trusted online nutrition and supplement store based in Israna, Haryana. Shop authentic Whey Protein, Mass Gainer, Pre Workout, Creatine, Himalayan Shilajit, Multivitamins, and Wellness essentials with fast India-wide delivery.";

export function updateDocumentSeo(title?: string, description?: string): void {
  if (typeof document === 'undefined') return;
  document.title = title ? `${title} | AD NUTRITION HUB` : DEFAULT_TITLE;
  const metaDesc = document.querySelector<HTMLMetaElement>('meta[name="description"]');
  if (metaDesc) {
    metaDesc.content = description || DEFAULT_DESCRIPTION;
  }
}
