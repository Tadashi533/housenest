import { PropertyEditor } from "@/components/AdminPanel";

export default async function Page({ params }) {
    const { id } = await params;
    return <PropertyEditor key={id} propertyId={id}/>;
}
