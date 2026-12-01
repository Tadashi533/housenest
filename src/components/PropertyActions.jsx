"use client";
import { EyeOff } from "lucide-react";
import { RowActions } from "@/components/RowActions";

export function PropertyActions({ property, onUnpublish }) {
    return <RowActions label={property.title} editHref={`/admin/properties/${property.dbId}/edit`} destructiveLabel="Unpublish" destructiveIcon={EyeOff} onRemove={() => onUnpublish(property)}/>;
}
