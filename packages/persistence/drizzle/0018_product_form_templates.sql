CREATE TABLE "product_form_templates" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"shop_id" uuid,
	"scope" text DEFAULT 'shop' NOT NULL,
	"visibility" text DEFAULT 'private' NOT NULL,
	"source_template_id" uuid,
	"name" text NOT NULL,
	"slug" text NOT NULL,
	"description" text,
	"is_active" boolean DEFAULT true NOT NULL,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL,
	"updated_at" timestamp with time zone DEFAULT now() NOT NULL,
	CONSTRAINT "product_form_templates_scope_ck" CHECK ("product_form_templates"."scope" in ('global', 'shop')),
	CONSTRAINT "product_form_templates_visibility_ck" CHECK ("product_form_templates"."visibility" in ('private', 'shared_pending', 'approved_global')),
	CONSTRAINT "product_form_templates_scope_shop_ck" CHECK (("product_form_templates"."scope" = 'global' and "product_form_templates"."shop_id" is null) or ("product_form_templates"."scope" = 'shop' and "product_form_templates"."shop_id" is not null))
);
--> statement-breakpoint
CREATE TABLE "product_form_template_fields" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"template_id" uuid NOT NULL,
	"attribute_id" uuid NOT NULL,
	"section" text DEFAULT 'essential' NOT NULL,
	"is_required" boolean DEFAULT false NOT NULL,
	"sort_order" integer DEFAULT 0 NOT NULL,
	"default_value" jsonb,
	"label_override" text,
	"unit_id_override" uuid,
	"options_override" jsonb,
	"conditional_rule_override" jsonb,
	"is_variant_option" boolean DEFAULT false NOT NULL,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL,
	"updated_at" timestamp with time zone DEFAULT now() NOT NULL,
	CONSTRAINT "product_form_template_fields_section_ck" CHECK ("product_form_template_fields"."section" in ('essential', 'additional'))
);
--> statement-breakpoint
CREATE TABLE "category_template_assignments" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"shop_id" uuid,
	"scope" text DEFAULT 'shop' NOT NULL,
	"category_id" uuid NOT NULL,
	"template_id" uuid NOT NULL,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL,
	"updated_at" timestamp with time zone DEFAULT now() NOT NULL,
	CONSTRAINT "category_template_assignments_scope_ck" CHECK ("category_template_assignments"."scope" in ('global', 'shop')),
	CONSTRAINT "category_template_assignments_scope_shop_ck" CHECK (("category_template_assignments"."scope" = 'global' and "category_template_assignments"."shop_id" is null) or ("category_template_assignments"."scope" = 'shop' and "category_template_assignments"."shop_id" is not null))
);
--> statement-breakpoint
ALTER TABLE "products" ADD COLUMN "template_id" uuid;
--> statement-breakpoint
ALTER TABLE "product_form_templates" ADD CONSTRAINT "product_form_templates_shop_id_shops_id_fk" FOREIGN KEY ("shop_id") REFERENCES "public"."shops"("id") ON DELETE cascade ON UPDATE no action;
--> statement-breakpoint
ALTER TABLE "product_form_templates" ADD CONSTRAINT "product_form_templates_source_template_id_product_form_templates_id_fk" FOREIGN KEY ("source_template_id") REFERENCES "public"."product_form_templates"("id") ON DELETE set null ON UPDATE no action;
--> statement-breakpoint
ALTER TABLE "product_form_template_fields" ADD CONSTRAINT "product_form_template_fields_template_id_product_form_templates_id_fk" FOREIGN KEY ("template_id") REFERENCES "public"."product_form_templates"("id") ON DELETE cascade ON UPDATE no action;
--> statement-breakpoint
ALTER TABLE "product_form_template_fields" ADD CONSTRAINT "product_form_template_fields_attribute_id_master_attributes_id_fk" FOREIGN KEY ("attribute_id") REFERENCES "public"."master_attributes"("id") ON DELETE cascade ON UPDATE no action;
--> statement-breakpoint
ALTER TABLE "product_form_template_fields" ADD CONSTRAINT "product_form_template_fields_unit_id_override_master_units_id_fk" FOREIGN KEY ("unit_id_override") REFERENCES "public"."master_units"("id") ON DELETE set null ON UPDATE no action;
--> statement-breakpoint
ALTER TABLE "category_template_assignments" ADD CONSTRAINT "category_template_assignments_shop_id_shops_id_fk" FOREIGN KEY ("shop_id") REFERENCES "public"."shops"("id") ON DELETE cascade ON UPDATE no action;
--> statement-breakpoint
ALTER TABLE "category_template_assignments" ADD CONSTRAINT "category_template_assignments_category_id_categories_id_fk" FOREIGN KEY ("category_id") REFERENCES "public"."categories"("id") ON DELETE cascade ON UPDATE no action;
--> statement-breakpoint
ALTER TABLE "category_template_assignments" ADD CONSTRAINT "category_template_assignments_template_id_product_form_templates_id_fk" FOREIGN KEY ("template_id") REFERENCES "public"."product_form_templates"("id") ON DELETE cascade ON UPDATE no action;
--> statement-breakpoint
ALTER TABLE "products" ADD CONSTRAINT "products_template_id_product_form_templates_id_fk" FOREIGN KEY ("template_id") REFERENCES "public"."product_form_templates"("id") ON DELETE set null ON UPDATE no action;
--> statement-breakpoint
CREATE UNIQUE INDEX "product_form_templates_shop_slug_uq" ON "product_form_templates" USING btree ("shop_id",lower(btrim("slug"))) WHERE "product_form_templates"."shop_id" is not null;
--> statement-breakpoint
CREATE UNIQUE INDEX "product_form_templates_global_slug_uq" ON "product_form_templates" USING btree (lower(btrim("slug"))) WHERE "product_form_templates"."scope" = 'global';
--> statement-breakpoint
CREATE INDEX "product_form_templates_scope_visibility_idx" ON "product_form_templates" USING btree ("scope","visibility");
--> statement-breakpoint
CREATE UNIQUE INDEX "product_form_template_fields_tpl_attr_uq" ON "product_form_template_fields" USING btree ("template_id","attribute_id");
--> statement-breakpoint
CREATE INDEX "product_form_template_fields_template_id_idx" ON "product_form_template_fields" USING btree ("template_id");
--> statement-breakpoint
CREATE UNIQUE INDEX "category_template_assignments_shop_cat_uq" ON "category_template_assignments" USING btree ("shop_id","category_id") WHERE "category_template_assignments"."shop_id" is not null;
--> statement-breakpoint
CREATE UNIQUE INDEX "category_template_assignments_global_cat_uq" ON "category_template_assignments" USING btree ("category_id") WHERE "category_template_assignments"."scope" = 'global';
--> statement-breakpoint
CREATE INDEX "category_template_assignments_template_id_idx" ON "category_template_assignments" USING btree ("template_id");
--> statement-breakpoint
-- Seed extra global units reused by product templates
INSERT INTO "master_units" ("shop_id", "scope", "visibility", "name", "symbol", "slug")
VALUES
	(NULL, 'global', 'approved_global', 'Watt', 'W', 'watt'),
	(NULL, 'global', 'approved_global', 'Volt', 'V', 'volt'),
	(NULL, 'global', 'approved_global', 'Ampere', 'A', 'ampere'),
	(NULL, 'global', 'approved_global', 'Milliampere Hour', 'mAh', 'mah'),
	(NULL, 'global', 'approved_global', 'Inch', 'in', 'inch'),
	(NULL, 'global', 'approved_global', 'Pages Per Minute', 'PPM', 'ppm')
ON CONFLICT DO NOTHING;
--> statement-breakpoint
-- Seed 9 starter global categories
INSERT INTO "categories" ("shop_id", "scope", "visibility", "parent_id", "name", "slug")
VALUES
	(NULL, 'global', 'approved_global', NULL, 'CCTV Cameras', 'cctv-cameras'),
	(NULL, 'global', 'approved_global', NULL, 'DVR, NVR and XVR', 'dvr-nvr-xvr'),
	(NULL, 'global', 'approved_global', NULL, 'CCTV Accessories, Power Supplies and Connectors', 'cctv-accessories-power-connectors'),
	(NULL, 'global', 'approved_global', NULL, 'Laptops and Desktops', 'laptops-desktops'),
	(NULL, 'global', 'approved_global', NULL, 'Laptop Spare Parts', 'laptop-spare-parts'),
	(NULL, 'global', 'approved_global', NULL, 'Mobiles and Mobile Spare Parts', 'mobiles-mobile-spare-parts'),
	(NULL, 'global', 'approved_global', NULL, 'Printers and Printer Spare Parts', 'printers-printer-spare-parts'),
	(NULL, 'global', 'approved_global', NULL, 'Networking Equipment', 'networking-equipment'),
	(NULL, 'global', 'approved_global', NULL, 'Other / Custom Products', 'other-custom-products')
ON CONFLICT DO NOTHING;
--> statement-breakpoint
-- Seed centralized global master attributes (reused across templates without duplication)
INSERT INTO "master_attributes" ("shop_id", "scope", "visibility", "name", "slug", "value_type", "unit_id", "allow_multiple", "options", "conditional_rule")
VALUES
	-- Shared attributes
	(NULL, 'global', 'approved_global', 'Warranty', 'warranty', 'text', NULL, false, '[]'::jsonb, NULL),
	(NULL, 'global', 'approved_global', 'Color', 'color', 'select', NULL, false, '[{"value":"white","label":"White"},{"value":"black","label":"Black"},{"value":"silver","label":"Silver"},{"value":"grey","label":"Grey"},{"value":"blue","label":"Blue"}]'::jsonb, NULL),
	(NULL, 'global', 'approved_global', 'Condition', 'condition', 'select', NULL, false, '[{"value":"original-new","label":"Original / New"},{"value":"oem","label":"OEM"},{"value":"compatible","label":"Compatible / Aftermarket"},{"value":"refurbished","label":"Refurbished"}]'::jsonb, NULL),
	(NULL, 'global', 'approved_global', 'RAM Capacity', 'ram-capacity', 'select', NULL, false, '[{"value":"4gb","label":"4 GB"},{"value":"8gb","label":"8 GB"},{"value":"16gb","label":"16 GB"},{"value":"32gb","label":"32 GB"},{"value":"64gb","label":"64 GB"}]'::jsonb, NULL),
	(NULL, 'global', 'approved_global', 'Storage Capacity', 'storage-capacity', 'select', NULL, false, '[{"value":"64gb","label":"64 GB"},{"value":"128gb","label":"128 GB"},{"value":"256gb","label":"256 GB"},{"value":"512gb","label":"512 GB"},{"value":"1tb","label":"1 TB"},{"value":"2tb","label":"2 TB"},{"value":"4tb","label":"4 TB"},{"value":"8tb","label":"8 TB"}]'::jsonb, NULL),
	-- CCTV Cameras (shape, movement, connectivity, power supply cleanly separated)
	(NULL, 'global', 'approved_global', 'Camera Shape', 'camera-shape', 'select', NULL, false, '[{"value":"dome","label":"Dome"},{"value":"bullet","label":"Bullet"},{"value":"turret","label":"Turret"},{"value":"cube","label":"Cube"},{"value":"box","label":"Box"},{"value":"fish-eye","label":"Fish-Eye"},{"value":"pinhole","label":"Pinhole"}]'::jsonb, NULL),
	(NULL, 'global', 'approved_global', 'Camera Movement', 'camera-movement', 'select', NULL, false, '[{"value":"fixed","label":"Fixed"},{"value":"pan-tilt-pt","label":"Pan-Tilt (PT)"},{"value":"pan-tilt-zoom-ptz","label":"Pan-Tilt-Zoom (PTZ)"},{"value":"motorized-varifocal","label":"Motorized Varifocal"}]'::jsonb, NULL),
	(NULL, 'global', 'approved_global', 'Connectivity', 'camera-connectivity', 'multi_select', NULL, true, '[{"value":"bnc","label":"BNC"},{"value":"ethernet-ip","label":"Ethernet / IP"},{"value":"wi-fi","label":"Wi-Fi"},{"value":"sim-4g-5g","label":"SIM (4G / 5G)"}]'::jsonb, NULL),
	(NULL, 'global', 'approved_global', 'Power Supply', 'power-supply', 'multi_select', NULL, true, '[{"value":"12v-dc","label":"12V DC"},{"value":"poe","label":"PoE (802.3af/at)"},{"value":"24v-ac","label":"24V AC"},{"value":"usb-5v","label":"USB / 5V"},{"value":"solar-battery","label":"Solar / Built-in Battery"}]'::jsonb, NULL),
	(NULL, 'global', 'approved_global', 'Resolution', 'resolution', 'select', NULL, false, '[{"value":"2mp","label":"2MP (1080p)"},{"value":"3mp","label":"3MP"},{"value":"4mp","label":"4MP"},{"value":"5mp","label":"5MP"},{"value":"6mp","label":"6MP"},{"value":"8mp-4k","label":"8MP (4K)"},{"value":"12mp","label":"12MP"}]'::jsonb, NULL),
	(NULL, 'global', 'approved_global', 'Lens Size', 'lens-size', 'select', NULL, false, '[{"value":"2-8mm","label":"2.8mm"},{"value":"3-6mm","label":"3.6mm"},{"value":"4mm","label":"4mm"},{"value":"6mm","label":"6mm"},{"value":"8mm","label":"8mm"},{"value":"2-8-12mm-varifocal","label":"2.8-12mm Varifocal"}]'::jsonb, NULL),
	(NULL, 'global', 'approved_global', 'BNC Signal Format', 'bnc-signal-format', 'select', NULL, false, '[{"value":"hd-tvi","label":"HD-TVI"},{"value":"hd-cvi","label":"HD-CVI"},{"value":"ahd","label":"AHD"},{"value":"cvbs","label":"CVBS"},{"value":"4-in-1","label":"4-in-1 Switchable"}]'::jsonb, '{"dependsOnAttributeSlug":"camera-connectivity","operator":"eq","value":"bnc"}'::jsonb),
	(NULL, 'global', 'approved_global', 'Wi-Fi Band', 'wifi-band', 'select', NULL, false, '[{"value":"2-4-ghz","label":"2.4 GHz"},{"value":"dual-band","label":"Dual-Band (2.4 / 5 GHz)"},{"value":"tri-band","label":"Tri-Band"}]'::jsonb, '{"dependsOnAttributeSlug":"camera-connectivity","operator":"eq","value":"wi-fi"}'::jsonb),
	(NULL, 'global', 'approved_global', 'Cellular / SIM Support', 'cellular-network', 'select', NULL, false, '[{"value":"4g-lte","label":"4G LTE"},{"value":"5g","label":"5G"},{"value":"dual-sim-4g","label":"Dual SIM 4G"}]'::jsonb, '{"dependsOnAttributeSlug":"camera-connectivity","operator":"eq","value":"sim-4g-5g"}'::jsonb),
	(NULL, 'global', 'approved_global', 'Optical Zoom', 'optical-zoom', 'select', NULL, false, '[{"value":"4x","label":"4x"},{"value":"10x","label":"10x"},{"value":"20x","label":"20x"},{"value":"25x","label":"25x"},{"value":"32x","label":"32x"},{"value":"40x","label":"40x"}]'::jsonb, '{"dependsOnAttributeSlug":"camera-movement","operator":"in","value":["pan-tilt-zoom-ptz","motorized-varifocal"]}'::jsonb),
	(NULL, 'global', 'approved_global', 'Night Vision Range', 'ir-night-vision-range', 'number', (SELECT id FROM master_units WHERE scope='global' AND slug='meter' LIMIT 1), false, '[]'::jsonb, NULL),
	(NULL, 'global', 'approved_global', 'Night Vision Mode', 'night-vision-mode', 'select', NULL, false, '[{"value":"ir-bw","label":"IR Black & White"},{"value":"full-color","label":"Full-Time Color"},{"value":"dual-light","label":"Smart Dual Light"}]'::jsonb, NULL),
	(NULL, 'global', 'approved_global', 'Weatherproof Rating', 'weatherproof-rating', 'select', NULL, false, '[{"value":"indoor","label":"Indoor"},{"value":"ip65","label":"IP65"},{"value":"ip66","label":"IP66"},{"value":"ip67","label":"IP67"},{"value":"ip68","label":"IP68"}]'::jsonb, NULL),
	(NULL, 'global', 'approved_global', 'Audio Support', 'audio-support', 'select', NULL, false, '[{"value":"none","label":"None"},{"value":"built-in-mic","label":"Built-in Mic"},{"value":"two-way-audio","label":"Two-Way Audio"}]'::jsonb, NULL),
	(NULL, 'global', 'approved_global', 'SD Card Support', 'storage-slot', 'select', NULL, false, '[{"value":"none","label":"None"},{"value":"128gb","label":"Up to 128 GB"},{"value":"256gb","label":"Up to 256 GB"},{"value":"512gb","label":"Up to 512 GB"}]'::jsonb, NULL),
	-- DVR, NVR and XVR
	(NULL, 'global', 'approved_global', 'Recorder Type', 'recorder-type', 'select', NULL, false, '[{"value":"dvr","label":"DVR"},{"value":"nvr","label":"NVR"},{"value":"xvr","label":"XVR (Hybrid)"}]'::jsonb, NULL),
	(NULL, 'global', 'approved_global', 'Channels', 'channels', 'select', NULL, false, '[{"value":"4-ch","label":"4 Channel"},{"value":"8-ch","label":"8 Channel"},{"value":"16-ch","label":"16 Channel"},{"value":"32-ch","label":"32 Channel"},{"value":"64-ch","label":"64 Channel"}]'::jsonb, NULL),
	(NULL, 'global', 'approved_global', 'Max Resolution Supported', 'max-resolution-supported', 'select', NULL, false, '[{"value":"1080p","label":"1080p (2MP)"},{"value":"4mp","label":"4MP"},{"value":"5mp","label":"5MP"},{"value":"8mp-4k","label":"8MP (4K)"},{"value":"12mp","label":"12MP"}]'::jsonb, NULL),
	(NULL, 'global', 'approved_global', 'SATA HDD Bays', 'sata-hdd-bays', 'number', NULL, false, '[]'::jsonb, NULL),
	(NULL, 'global', 'approved_global', 'PoE Ports', 'poe-ports', 'number', NULL, false, '[]'::jsonb, '{"dependsOnAttributeSlug":"recorder-type","operator":"eq","value":"nvr"}'::jsonb),
	(NULL, 'global', 'approved_global', 'Video Compression', 'video-compression', 'select', NULL, false, '[{"value":"h265-plus","label":"H.265+"},{"value":"h265","label":"H.265"},{"value":"h264","label":"H.264"}]'::jsonb, NULL),
	(NULL, 'global', 'approved_global', 'HDMI / VGA Output', 'display-output', 'text', NULL, false, '[]'::jsonb, NULL),
	-- CCTV Accessories, Power Supplies and Connectors
	(NULL, 'global', 'approved_global', 'Accessory Type', 'cctv-accessory-type', 'select', NULL, false, '[{"value":"smps","label":"SMPS Power Supply"},{"value":"dc-adapter","label":"DC Power Adapter"},{"value":"bnc-connector","label":"BNC Connector"},{"value":"dc-pin","label":"DC Pin"},{"value":"coaxial-cable","label":"Coaxial Cable (3+1 / RG6)"},{"value":"cat6-cable","label":"Cat6 / LAN Cable"},{"value":"pvc-rack-box","label":"PVC Box / Rack"},{"value":"balun","label":"Video Balun"}]'::jsonb, NULL),
	(NULL, 'global', 'approved_global', 'Output Voltage', 'output-voltage', 'number', (SELECT id FROM master_units WHERE scope='global' AND slug='volt' LIMIT 1), false, '[]'::jsonb, NULL),
	(NULL, 'global', 'approved_global', 'Current Rating', 'current-rating', 'number', (SELECT id FROM master_units WHERE scope='global' AND slug='ampere' LIMIT 1), false, '[]'::jsonb, NULL),
	(NULL, 'global', 'approved_global', 'Output Channels', 'output-channels', 'select', NULL, false, '[{"value":"4-ch","label":"4 Channel"},{"value":"8-ch","label":"8 Channel"},{"value":"16-ch","label":"16 Channel"}]'::jsonb, '{"dependsOnAttributeSlug":"cctv-accessory-type","operator":"eq","value":"smps"}'::jsonb),
	(NULL, 'global', 'approved_global', 'Cable Length', 'cable-length', 'number', (SELECT id FROM master_units WHERE scope='global' AND slug='meter' LIMIT 1), false, '[]'::jsonb, '{"dependsOnAttributeSlug":"cctv-accessory-type","operator":"in","value":["coaxial-cable","cat6-cable"]}'::jsonb),
	(NULL, 'global', 'approved_global', 'Material / Enclosure', 'material-enclosure', 'text', NULL, false, '[]'::jsonb, NULL),
	-- Laptops and Desktops
	(NULL, 'global', 'approved_global', 'System Type', 'system-type', 'select', NULL, false, '[{"value":"laptop","label":"Laptop"},{"value":"desktop","label":"Desktop"},{"value":"all-in-one","label":"All-in-One"}]'::jsonb, NULL),
	(NULL, 'global', 'approved_global', 'Processor', 'processor', 'text', NULL, false, '[]'::jsonb, NULL),
	(NULL, 'global', 'approved_global', 'Storage Type', 'storage-type', 'select', NULL, false, '[{"value":"nvme-ssd","label":"NVMe SSD"},{"value":"sata-ssd","label":"SATA SSD"},{"value":"hdd","label":"HDD"},{"value":"ssd-hdd","label":"SSD + HDD"}]'::jsonb, NULL),
	(NULL, 'global', 'approved_global', 'Screen Size', 'screen-size', 'number', (SELECT id FROM master_units WHERE scope='global' AND slug='inch' LIMIT 1), false, '[]'::jsonb, '{"dependsOnAttributeSlug":"system-type","operator":"in","value":["laptop","all-in-one"]}'::jsonb),
	(NULL, 'global', 'approved_global', 'PSU Wattage', 'psu-wattage', 'number', (SELECT id FROM master_units WHERE scope='global' AND slug='watt' LIMIT 1), false, '[]'::jsonb, '{"dependsOnAttributeSlug":"system-type","operator":"eq","value":"desktop"}'::jsonb),
	(NULL, 'global', 'approved_global', 'Graphics / GPU', 'graphics-gpu', 'text', NULL, false, '[]'::jsonb, NULL),
	(NULL, 'global', 'approved_global', 'Operating System', 'operating-system', 'select', NULL, false, '[{"value":"windows-11","label":"Windows 11"},{"value":"windows-10","label":"Windows 10"},{"value":"dos-linux","label":"DOS / Linux"},{"value":"macos","label":"macOS"}]'::jsonb, NULL),
	-- Laptop Spare Parts
	(NULL, 'global', 'approved_global', 'Laptop Part Type', 'laptop-part-type', 'select', NULL, false, '[{"value":"battery","label":"Battery"},{"value":"adapter","label":"Power Adapter / Charger"},{"value":"keyboard","label":"Keyboard"},{"value":"display","label":"Display Screen"},{"value":"ram","label":"RAM Module"},{"value":"ssd","label":"SSD / Storage"},{"value":"cooling-fan","label":"Cooling Fan"},{"value":"hinge-body","label":"Hinge / Body Panel"}]'::jsonb, NULL),
	(NULL, 'global', 'approved_global', 'Wattage', 'wattage', 'number', (SELECT id FROM master_units WHERE scope='global' AND slug='watt' LIMIT 1), false, '[]'::jsonb, '{"dependsOnAttributeSlug":"laptop-part-type","operator":"eq","value":"adapter"}'::jsonb),
	(NULL, 'global', 'approved_global', 'Connector / Pin Size', 'connector-pin-size', 'text', NULL, false, '[]'::jsonb, '{"dependsOnAttributeSlug":"laptop-part-type","operator":"eq","value":"adapter"}'::jsonb),
	(NULL, 'global', 'approved_global', 'Panel Resolution', 'panel-resolution', 'select', NULL, false, '[{"value":"hd","label":"HD (1366x768)"},{"value":"fhd","label":"Full HD (1920x1080)"},{"value":"qhd","label":"QHD / 2K"},{"value":"uhd-4k","label":"4K UHD"}]'::jsonb, '{"dependsOnAttributeSlug":"laptop-part-type","operator":"eq","value":"display"}'::jsonb),
	(NULL, 'global', 'approved_global', 'Backlit Keyboard', 'backlit-keyboard', 'boolean', NULL, false, '[]'::jsonb, '{"dependsOnAttributeSlug":"laptop-part-type","operator":"eq","value":"keyboard"}'::jsonb),
	(NULL, 'global', 'approved_global', 'Battery Capacity', 'battery-capacity-mah', 'number', (SELECT id FROM master_units WHERE scope='global' AND slug='mah' LIMIT 1), false, '[]'::jsonb, NULL),
	-- Mobiles and Mobile Spare Parts
	(NULL, 'global', 'approved_global', 'Mobile Item Kind', 'mobile-item-kind', 'select', NULL, false, '[{"value":"smartphone","label":"Smartphone / Mobile"},{"value":"spare-part","label":"Mobile Spare Part"}]'::jsonb, NULL),
	(NULL, 'global', 'approved_global', 'Mobile Part Type', 'mobile-part-type', 'select', NULL, false, '[{"value":"display-combo","label":"Display Combo"},{"value":"battery","label":"Battery"},{"value":"charging-port","label":"Charging Port / Flex"},{"value":"back-panel","label":"Back Panel / Housing"},{"value":"camera-module","label":"Camera Module"}]'::jsonb, '{"dependsOnAttributeSlug":"mobile-item-kind","operator":"eq","value":"spare-part"}'::jsonb),
	(NULL, 'global', 'approved_global', 'Network Support', 'mobile-network', 'select', NULL, false, '[{"value":"5g","label":"5G"},{"value":"4g-lte","label":"4G LTE"},{"value":"feature-2g","label":"2G / Feature"}]'::jsonb, '{"dependsOnAttributeSlug":"mobile-item-kind","operator":"eq","value":"smartphone"}'::jsonb),
	(NULL, 'global', 'approved_global', 'Display Technology', 'display-technology', 'select', NULL, false, '[{"value":"amoled-oled","label":"AMOLED / OLED"},{"value":"ips-lcd","label":"IPS LCD"},{"value":"tft","label":"TFT / Original Pull"}]'::jsonb, '{"dependsOnAttributeSlug":"mobile-part-type","operator":"eq","value":"display-combo"}'::jsonb),
	(NULL, 'global', 'approved_global', 'With Frame', 'with-frame', 'boolean', NULL, false, '[]'::jsonb, '{"dependsOnAttributeSlug":"mobile-part-type","operator":"eq","value":"display-combo"}'::jsonb),
	-- Printers and Printer Spare Parts
	(NULL, 'global', 'approved_global', 'Printer Item Kind', 'printer-item-kind', 'select', NULL, false, '[{"value":"printer","label":"Printer"},{"value":"spare-part","label":"Printer Spare Part / Consumable"}]'::jsonb, NULL),
	(NULL, 'global', 'approved_global', 'Print Technology', 'print-technology', 'select', NULL, false, '[{"value":"laser","label":"Laser"},{"value":"ink-tank","label":"Ink Tank"},{"value":"inkjet","label":"Inkjet"},{"value":"thermal","label":"Thermal"},{"value":"dot-matrix","label":"Dot Matrix"}]'::jsonb, NULL),
	(NULL, 'global', 'approved_global', 'Printer Part Type', 'printer-part-type', 'select', NULL, false, '[{"value":"toner-cartridge","label":"Toner Cartridge"},{"value":"ink-bottle","label":"Ink Bottle"},{"value":"drum-unit","label":"Drum Unit"},{"value":"fuser-assembly","label":"Fuser Assembly"},{"value":"pickup-roller","label":"Pickup Roller"},{"value":"printhead","label":"Printhead"}]'::jsonb, '{"dependsOnAttributeSlug":"printer-item-kind","operator":"eq","value":"spare-part"}'::jsonb),
	(NULL, 'global', 'approved_global', 'Printer Functions', 'printer-functions', 'select', NULL, false, '[{"value":"print-only","label":"Print Only"},{"value":"print-scan-copy","label":"Print / Scan / Copy"},{"value":"all-in-one-fax","label":"All-in-One with ADF/Fax"}]'::jsonb, '{"dependsOnAttributeSlug":"printer-item-kind","operator":"eq","value":"printer"}'::jsonb),
	(NULL, 'global', 'approved_global', 'Printer Connectivity', 'printer-connectivity', 'multi_select', NULL, true, '[{"value":"usb","label":"USB"},{"value":"wi-fi","label":"Wi-Fi"},{"value":"ethernet-lan","label":"Ethernet LAN"},{"value":"bluetooth","label":"Bluetooth"}]'::jsonb, '{"dependsOnAttributeSlug":"printer-item-kind","operator":"eq","value":"printer"}'::jsonb),
	(NULL, 'global', 'approved_global', 'Auto Duplex', 'auto-duplex', 'boolean', NULL, false, '[]'::jsonb, '{"dependsOnAttributeSlug":"printer-item-kind","operator":"eq","value":"printer"}'::jsonb),
	(NULL, 'global', 'approved_global', 'Print Speed', 'print-speed-ppm', 'number', (SELECT id FROM master_units WHERE scope='global' AND slug='ppm' LIMIT 1), false, '[]'::jsonb, '{"dependsOnAttributeSlug":"printer-item-kind","operator":"eq","value":"printer"}'::jsonb),
	(NULL, 'global', 'approved_global', 'Page Yield', 'page-yield', 'number', NULL, false, '[]'::jsonb, '{"dependsOnAttributeSlug":"printer-item-kind","operator":"eq","value":"spare-part"}'::jsonb),
	-- Networking Equipment
	(NULL, 'global', 'approved_global', 'Device Type', 'network-device-type', 'select', NULL, false, '[{"value":"router","label":"Wi-Fi Router"},{"value":"switch","label":"Network Switch"},{"value":"access-point","label":"Access Point"},{"value":"ont-modem","label":"ONT / Fiber Modem"},{"value":"media-converter","label":"Media Converter"},{"value":"patch-panel","label":"Patch Panel"}]'::jsonb, NULL),
	(NULL, 'global', 'approved_global', 'Port Speed', 'port-speed', 'select', NULL, false, '[{"value":"100m","label":"Fast Ethernet (10/100M)"},{"value":"1g","label":"Gigabit (1G)"},{"value":"2-5g","label":"2.5G Multi-Gig"},{"value":"10g","label":"10G SFP+"}]'::jsonb, NULL),
	(NULL, 'global', 'approved_global', 'Port Count', 'port-count', 'number', NULL, false, '[]'::jsonb, NULL),
	(NULL, 'global', 'approved_global', 'Switch Management', 'switch-management', 'select', NULL, false, '[{"value":"unmanaged","label":"Unmanaged"},{"value":"smart-managed","label":"Smart Managed"},{"value":"l2-l3-managed","label":"L2/L3 Managed"}]'::jsonb, '{"dependsOnAttributeSlug":"network-device-type","operator":"eq","value":"switch"}'::jsonb),
	(NULL, 'global', 'approved_global', 'PoE Budget', 'poe-budget-watts', 'number', (SELECT id FROM master_units WHERE scope='global' AND slug='watt' LIMIT 1), false, '[]'::jsonb, '{"dependsOnAttributeSlug":"network-device-type","operator":"eq","value":"switch"}'::jsonb),
	(NULL, 'global', 'approved_global', 'Wi-Fi Standard', 'wifi-standard', 'select', NULL, false, '[{"value":"wi-fi-5","label":"Wi-Fi 5 (AC)"},{"value":"wi-fi-6","label":"Wi-Fi 6 (AX)"},{"value":"wi-fi-6e","label":"Wi-Fi 6E"},{"value":"wi-fi-7","label":"Wi-Fi 7"}]'::jsonb, '{"dependsOnAttributeSlug":"network-device-type","operator":"in","value":["router","access-point","ont-modem"]}'::jsonb),
	(NULL, 'global', 'approved_global', 'Rack Mountable', 'rack-mountable', 'boolean', NULL, false, '[]'::jsonb, NULL),
	-- Other / Custom Products
	(NULL, 'global', 'approved_global', 'Product Type / Sub-type', 'product-subtype', 'text', NULL, false, '[]'::jsonb, NULL),
	(NULL, 'global', 'approved_global', 'Key Specification', 'key-specification', 'text', NULL, false, '[]'::jsonb, NULL),
	(NULL, 'global', 'approved_global', 'Dimensions / Size', 'dimensions-size', 'text', NULL, false, '[]'::jsonb, NULL)
ON CONFLICT DO NOTHING;
--> statement-breakpoint
-- Seed the 9 global product form templates
INSERT INTO "product_form_templates" ("shop_id", "scope", "visibility", "name", "slug", "description")
VALUES
	(NULL, 'global', 'approved_global', 'CCTV Cameras', 'cctv-cameras', 'Separates camera shape, movement, connectivity (BNC, IP, Wi-Fi, SIM & hybrid), and power supply.'),
	(NULL, 'global', 'approved_global', 'DVR, NVR and XVR', 'dvr-nvr-xvr', 'Recorders with channels, supported resolution, SATA HDD bays, and PoE ports for NVR.'),
	(NULL, 'global', 'approved_global', 'CCTV Accessories, Power Supplies and Connectors', 'cctv-accessories-power-connectors', 'SMPS power supplies, BNC/DC connectors, coaxial/Cat6 cables, racks, and baluns.'),
	(NULL, 'global', 'approved_global', 'Laptops and Desktops', 'laptops-desktops', 'Systems with processor, RAM, storage, screen size, PSU wattage, GPU, and OS.'),
	(NULL, 'global', 'approved_global', 'Laptop Spare Parts', 'laptop-spare-parts', 'Batteries, adapters, keyboards, screens, RAM, SSDs, and cooling spares.'),
	(NULL, 'global', 'approved_global', 'Mobiles and Mobile Spare Parts', 'mobiles-mobile-spare-parts', 'Smartphones and mobile spare parts including display combos, batteries, and housings.'),
	(NULL, 'global', 'approved_global', 'Printers and Printer Spare Parts', 'printers-printer-spare-parts', 'Printers, toner cartridges, ink bottles, drums, fusers, and rollers.'),
	(NULL, 'global', 'approved_global', 'Networking Equipment', 'networking-equipment', 'Routers, switches, access points, ONTs, media converters, and patch panels.'),
	(NULL, 'global', 'approved_global', 'Other / Custom Products', 'other-custom-products', 'Flexible starter template for custom or general hardware items.')
ON CONFLICT DO NOTHING;
--> statement-breakpoint
-- Seed template fields and default category assignments idempotently
DO $$
DECLARE
	v_tpl uuid;
	v_cat uuid;
BEGIN
	-- 1. CCTV Cameras
	SELECT id INTO v_tpl FROM product_form_templates WHERE scope='global' AND slug='cctv-cameras' LIMIT 1;
	SELECT id INTO v_cat FROM categories WHERE scope='global' AND slug='cctv-cameras' LIMIT 1;
	IF v_tpl IS NOT NULL THEN
		INSERT INTO product_form_template_fields (template_id, attribute_id, section, is_required, sort_order, default_value, is_variant_option)
		SELECT v_tpl, a.id, v.sec, v.req, v.ord, v.def::jsonb, v.var
		FROM (VALUES
			('camera-shape', 'essential', true, 1, 'null', false),
			('camera-movement', 'essential', true, 2, '"fixed"', false),
			('camera-connectivity', 'essential', true, 3, 'null', false),
			('power-supply', 'essential', true, 4, '["12v-dc"]', false),
			('resolution', 'essential', true, 5, 'null', true),
			('lens-size', 'essential', false, 6, '"3-6mm"', true),
			('bnc-signal-format', 'essential', false, 7, '"4-in-1"', false),
			('wifi-band', 'essential', true, 8, '"2-4-ghz"', false),
			('cellular-network', 'essential', true, 9, '"4g-lte"', false),
			('optical-zoom', 'essential', false, 10, 'null', false),
			('ir-night-vision-range', 'additional', false, 11, 'null', false),
			('night-vision-mode', 'additional', false, 12, 'null', false),
			('weatherproof-rating', 'additional', false, 13, 'null', false),
			('audio-support', 'additional', false, 14, 'null', false),
			('storage-slot', 'additional', false, 15, 'null', false),
			('color', 'additional', false, 16, 'null', true),
			('warranty', 'additional', false, 17, 'null', false)
		) AS v(slug, sec, req, ord, def, var)
		JOIN master_attributes a ON a.scope='global' AND a.slug=v.slug
		ON CONFLICT DO NOTHING;
		IF v_cat IS NOT NULL THEN
			INSERT INTO category_template_assignments (shop_id, scope, category_id, template_id)
			VALUES (NULL, 'global', v_cat, v_tpl) ON CONFLICT DO NOTHING;
		END IF;
	END IF;

	-- 2. DVR, NVR and XVR
	SELECT id INTO v_tpl FROM product_form_templates WHERE scope='global' AND slug='dvr-nvr-xvr' LIMIT 1;
	SELECT id INTO v_cat FROM categories WHERE scope='global' AND slug='dvr-nvr-xvr' LIMIT 1;
	IF v_tpl IS NOT NULL THEN
		INSERT INTO product_form_template_fields (template_id, attribute_id, section, is_required, sort_order, default_value, is_variant_option)
		SELECT v_tpl, a.id, v.sec, v.req, v.ord, v.def::jsonb, v.var
		FROM (VALUES
			('recorder-type', 'essential', true, 1, 'null', false),
			('channels', 'essential', true, 2, 'null', true),
			('max-resolution-supported', 'essential', true, 3, 'null', false),
			('sata-hdd-bays', 'essential', false, 4, '1', false),
			('poe-ports', 'essential', false, 5, 'null', false),
			('storage-capacity', 'additional', false, 6, 'null', true),
			('video-compression', 'additional', false, 7, '"h265-plus"', false),
			('display-output', 'additional', false, 8, 'null', false),
			('warranty', 'additional', false, 9, 'null', false)
		) AS v(slug, sec, req, ord, def, var)
		JOIN master_attributes a ON a.scope='global' AND a.slug=v.slug
		ON CONFLICT DO NOTHING;
		IF v_cat IS NOT NULL THEN
			INSERT INTO category_template_assignments (shop_id, scope, category_id, template_id)
			VALUES (NULL, 'global', v_cat, v_tpl) ON CONFLICT DO NOTHING;
		END IF;
	END IF;

	-- 3. CCTV Accessories, Power Supplies and Connectors
	SELECT id INTO v_tpl FROM product_form_templates WHERE scope='global' AND slug='cctv-accessories-power-connectors' LIMIT 1;
	SELECT id INTO v_cat FROM categories WHERE scope='global' AND slug='cctv-accessories-power-connectors' LIMIT 1;
	IF v_tpl IS NOT NULL THEN
		INSERT INTO product_form_template_fields (template_id, attribute_id, section, is_required, sort_order, default_value, is_variant_option)
		SELECT v_tpl, a.id, v.sec, v.req, v.ord, v.def::jsonb, v.var
		FROM (VALUES
			('cctv-accessory-type', 'essential', true, 1, 'null', false),
			('output-voltage', 'essential', false, 2, '12', false),
			('current-rating', 'essential', false, 3, 'null', true),
			('output-channels', 'essential', false, 4, 'null', true),
			('cable-length', 'essential', false, 5, 'null', true),
			('material-enclosure', 'additional', false, 6, 'null', false),
			('warranty', 'additional', false, 7, 'null', false)
		) AS v(slug, sec, req, ord, def, var)
		JOIN master_attributes a ON a.scope='global' AND a.slug=v.slug
		ON CONFLICT DO NOTHING;
		IF v_cat IS NOT NULL THEN
			INSERT INTO category_template_assignments (shop_id, scope, category_id, template_id)
			VALUES (NULL, 'global', v_cat, v_tpl) ON CONFLICT DO NOTHING;
		END IF;
	END IF;

	-- 4. Laptops and Desktops
	SELECT id INTO v_tpl FROM product_form_templates WHERE scope='global' AND slug='laptops-desktops' LIMIT 1;
	SELECT id INTO v_cat FROM categories WHERE scope='global' AND slug='laptops-desktops' LIMIT 1;
	IF v_tpl IS NOT NULL THEN
		INSERT INTO product_form_template_fields (template_id, attribute_id, section, is_required, sort_order, default_value, is_variant_option)
		SELECT v_tpl, a.id, v.sec, v.req, v.ord, v.def::jsonb, v.var
		FROM (VALUES
			('system-type', 'essential', true, 1, '"laptop"', false),
			('processor', 'essential', true, 2, 'null', false),
			('ram-capacity', 'essential', true, 3, 'null', true),
			('storage-type', 'essential', false, 4, '"nvme-ssd"', false),
			('storage-capacity', 'essential', true, 5, 'null', true),
			('screen-size', 'essential', false, 6, 'null', false),
			('psu-wattage', 'essential', false, 7, 'null', false),
			('graphics-gpu', 'additional', false, 8, 'null', false),
			('operating-system', 'additional', false, 9, 'null', false),
			('color', 'additional', false, 10, 'null', true),
			('warranty', 'additional', false, 11, 'null', false)
		) AS v(slug, sec, req, ord, def, var)
		JOIN master_attributes a ON a.scope='global' AND a.slug=v.slug
		ON CONFLICT DO NOTHING;
		IF v_cat IS NOT NULL THEN
			INSERT INTO category_template_assignments (shop_id, scope, category_id, template_id)
			VALUES (NULL, 'global', v_cat, v_tpl) ON CONFLICT DO NOTHING;
		END IF;
	END IF;

	-- 5. Laptop Spare Parts
	SELECT id INTO v_tpl FROM product_form_templates WHERE scope='global' AND slug='laptop-spare-parts' LIMIT 1;
	SELECT id INTO v_cat FROM categories WHERE scope='global' AND slug='laptop-spare-parts' LIMIT 1;
	IF v_tpl IS NOT NULL THEN
		INSERT INTO product_form_template_fields (template_id, attribute_id, section, is_required, sort_order, default_value, is_variant_option)
		SELECT v_tpl, a.id, v.sec, v.req, v.ord, v.def::jsonb, v.var
		FROM (VALUES
			('laptop-part-type', 'essential', true, 1, 'null', false),
			('condition', 'essential', true, 2, '"original-new"', true),
			('wattage', 'essential', false, 3, 'null', true),
			('connector-pin-size', 'essential', false, 4, 'null', false),
			('panel-resolution', 'essential', false, 5, 'null', false),
			('backlit-keyboard', 'essential', false, 6, 'false', false),
			('battery-capacity-mah', 'additional', false, 7, 'null', false),
			('output-voltage', 'additional', false, 8, 'null', false),
			('warranty', 'additional', false, 9, 'null', false)
		) AS v(slug, sec, req, ord, def, var)
		JOIN master_attributes a ON a.scope='global' AND a.slug=v.slug
		ON CONFLICT DO NOTHING;
		IF v_cat IS NOT NULL THEN
			INSERT INTO category_template_assignments (shop_id, scope, category_id, template_id)
			VALUES (NULL, 'global', v_cat, v_tpl) ON CONFLICT DO NOTHING;
		END IF;
	END IF;

	-- 6. Mobiles and Mobile Spare Parts
	SELECT id INTO v_tpl FROM product_form_templates WHERE scope='global' AND slug='mobiles-mobile-spare-parts' LIMIT 1;
	SELECT id INTO v_cat FROM categories WHERE scope='global' AND slug='mobiles-mobile-spare-parts' LIMIT 1;
	IF v_tpl IS NOT NULL THEN
		INSERT INTO product_form_template_fields (template_id, attribute_id, section, is_required, sort_order, default_value, is_variant_option)
		SELECT v_tpl, a.id, v.sec, v.req, v.ord, v.def::jsonb, v.var
		FROM (VALUES
			('mobile-item-kind', 'essential', true, 1, '"smartphone"', false),
			('mobile-part-type', 'essential', true, 2, 'null', false),
			('mobile-network', 'essential', false, 3, '"5g"', false),
			('display-technology', 'essential', false, 4, 'null', true),
			('with-frame', 'essential', false, 5, 'false', true),
			('ram-capacity', 'additional', false, 6, 'null', true),
			('storage-capacity', 'additional', false, 7, 'null', true),
			('battery-capacity-mah', 'additional', false, 8, 'null', false),
			('color', 'additional', false, 9, 'null', true),
			('condition', 'additional', false, 10, '"original-new"', true),
			('warranty', 'additional', false, 11, 'null', false)
		) AS v(slug, sec, req, ord, def, var)
		JOIN master_attributes a ON a.scope='global' AND a.slug=v.slug
		ON CONFLICT DO NOTHING;
		IF v_cat IS NOT NULL THEN
			INSERT INTO category_template_assignments (shop_id, scope, category_id, template_id)
			VALUES (NULL, 'global', v_cat, v_tpl) ON CONFLICT DO NOTHING;
		END IF;
	END IF;

	-- 7. Printers and Printer Spare Parts
	SELECT id INTO v_tpl FROM product_form_templates WHERE scope='global' AND slug='printers-printer-spare-parts' LIMIT 1;
	SELECT id INTO v_cat FROM categories WHERE scope='global' AND slug='printers-printer-spare-parts' LIMIT 1;
	IF v_tpl IS NOT NULL THEN
		INSERT INTO product_form_template_fields (template_id, attribute_id, section, is_required, sort_order, default_value, is_variant_option)
		SELECT v_tpl, a.id, v.sec, v.req, v.ord, v.def::jsonb, v.var
		FROM (VALUES
			('printer-item-kind', 'essential', true, 1, '"printer"', false),
			('print-technology', 'essential', true, 2, 'null', false),
			('printer-part-type', 'essential', true, 3, 'null', false),
			('printer-functions', 'essential', false, 4, '"print-scan-copy"', false),
			('printer-connectivity', 'essential', false, 5, '["usb"]', false),
			('auto-duplex', 'additional', false, 6, 'false', false),
			('print-speed-ppm', 'additional', false, 7, 'null', false),
			('page-yield', 'additional', false, 8, 'null', false),
			('color', 'additional', false, 9, 'null', true),
			('warranty', 'additional', false, 10, 'null', false)
		) AS v(slug, sec, req, ord, def, var)
		JOIN master_attributes a ON a.scope='global' AND a.slug=v.slug
		ON CONFLICT DO NOTHING;
		IF v_cat IS NOT NULL THEN
			INSERT INTO category_template_assignments (shop_id, scope, category_id, template_id)
			VALUES (NULL, 'global', v_cat, v_tpl) ON CONFLICT DO NOTHING;
		END IF;
	END IF;

	-- 8. Networking Equipment
	SELECT id INTO v_tpl FROM product_form_templates WHERE scope='global' AND slug='networking-equipment' LIMIT 1;
	SELECT id INTO v_cat FROM categories WHERE scope='global' AND slug='networking-equipment' LIMIT 1;
	IF v_tpl IS NOT NULL THEN
		INSERT INTO product_form_template_fields (template_id, attribute_id, section, is_required, sort_order, default_value, is_variant_option)
		SELECT v_tpl, a.id, v.sec, v.req, v.ord, v.def::jsonb, v.var
		FROM (VALUES
			('network-device-type', 'essential', true, 1, 'null', false),
			('port-speed', 'essential', true, 2, '"1g"', false),
			('port-count', 'essential', false, 3, 'null', true),
			('switch-management', 'essential', false, 4, '"unmanaged"', false),
			('poe-budget-watts', 'essential', false, 5, 'null', false),
			('wifi-standard', 'essential', false, 6, '"wi-fi-6"', false),
			('rack-mountable', 'additional', false, 7, 'false', false),
			('warranty', 'additional', false, 8, 'null', false)
		) AS v(slug, sec, req, ord, def, var)
		JOIN master_attributes a ON a.scope='global' AND a.slug=v.slug
		ON CONFLICT DO NOTHING;
		IF v_cat IS NOT NULL THEN
			INSERT INTO category_template_assignments (shop_id, scope, category_id, template_id)
			VALUES (NULL, 'global', v_cat, v_tpl) ON CONFLICT DO NOTHING;
		END IF;
	END IF;

	-- 9. Other / Custom Products
	SELECT id INTO v_tpl FROM product_form_templates WHERE scope='global' AND slug='other-custom-products' LIMIT 1;
	SELECT id INTO v_cat FROM categories WHERE scope='global' AND slug='other-custom-products' LIMIT 1;
	IF v_tpl IS NOT NULL THEN
		INSERT INTO product_form_template_fields (template_id, attribute_id, section, is_required, sort_order, default_value, is_variant_option)
		SELECT v_tpl, a.id, v.sec, v.req, v.ord, v.def::jsonb, v.var
		FROM (VALUES
			('product-subtype', 'essential', false, 1, 'null', false),
			('key-specification', 'essential', false, 2, 'null', false),
			('dimensions-size', 'additional', false, 3, 'null', false),
			('color', 'additional', false, 4, 'null', true),
			('warranty', 'additional', false, 5, 'null', false)
		) AS v(slug, sec, req, ord, def, var)
		JOIN master_attributes a ON a.scope='global' AND a.slug=v.slug
		ON CONFLICT DO NOTHING;
		IF v_cat IS NOT NULL THEN
			INSERT INTO category_template_assignments (shop_id, scope, category_id, template_id)
			VALUES (NULL, 'global', v_cat, v_tpl) ON CONFLICT DO NOTHING;
		END IF;
	END IF;
END $$;
