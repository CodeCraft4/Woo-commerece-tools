import { supabase, supabaseAdmin } from "../supabase/supabase";
import { toast } from 'react-hot-toast';

// Fetch all cards from the database
export const fetchAllCardsFromDB = async () => {
  const { data, error } = await supabase.from("cards").select("*");
  if (error) throw new Error(error.message);
  return data;
};

export const fetchAllCardsLight = async () => {
  const { data, error } = await supabase
    .from("cards")
    .select(`
      id,
      cardname,
      cardcategory,
      subCategory,
      subSubCategory,
      imageurl,
      lastpageimageurl,
      accessplan
    `);

  if (error) throw error;
  return data ?? [];
};


export const fetchCardById = async (id: string) => {
  const { data, error } = await supabase
    .from("cards")
    // This list matches the deployed legacy card schema. Do not add template
    // columns here: one absent PostgREST column rejects the whole request.
    .select(`
      id,
      cardname,
      cardcategory,
      subCategory,
      subSubCategory,
      description,
      sku,
      accessplan,
      actualprice,
      a4price,
      a5price,
      usletter,
      saleprice,
      salea4price,
      salea5price,
      saleusletter,
      polygonlayout
    `)
    .eq("id", id)
    .single();

  if (error) throw error;
  return data;
};

export const fetchCardProductDetailsById = async (id: string | number) => {
  const { data, error } = await supabase
    .from("cards")
    .select(`
      id,
      cardname,
      cardcategory,
      subCategory,
      subSubCategory,
      description,
      sku,
      accessplan,
      actualprice,
      a4price,
      a5price,
      usletter,
      saleprice,
      salea4price,
      salea5price,
      saleusletter,
      polygonlayout
    `)
    .eq("id", id)
    .single();

  if (error) throw error;
  return data;
};


// Fetch all Categories from Subapase.
export const fetchAllCategoriesFromDB = async () => {
  const { data, error } = await supabase
    .from("categories")
    .select("id,name,image_base64,subcategories,sub_subcategories,created_at");
  if (error) throw new Error(error.message);

  const MUG_DEFAULT_SUBS = ["Initials/Name", "Slogans"];
  const MUG_SUBSUB_ALL = [
    "For Her",
    "For Him",
    "Age",
    "Friends",
    "Kids",
    "General",
    "Write your own",
  ];
  const normalized = (data ?? []).map((row: any) => {
    const name = String(row?.name ?? "");
    if (!/mug/i.test(name)) return row;
    const existing = Array.isArray(row?.subcategories) ? row.subcategories : [];
    const lower = new Set(existing.map((v: string) => v.toLowerCase()));
    const merged = [...existing];
    for (const label of MUG_DEFAULT_SUBS) {
      const key = label.toLowerCase();
      if (!lower.has(key)) {
        merged.push(label);
        lower.add(key);
      }
    }
    const subSub = typeof row?.sub_subcategories === "object" && row?.sub_subcategories
      ? { ...row.sub_subcategories }
      : {};
    for (const parent of MUG_DEFAULT_SUBS) {
      const list = Array.isArray(subSub[parent]) ? subSub[parent] : [];
      const set = new Set(list.map((v: string) => String(v).toLowerCase()));
      const next = [...list];
      for (const label of MUG_SUBSUB_ALL) {
        const key = label.toLowerCase();
        if (!set.has(key)) {
          next.push(label);
          set.add(key);
        }
      }
      subSub[parent] = next;
    }
    return { ...row, subcategories: merged, sub_subcategories: subSub };
  });

  return normalized.slice().sort((a: any, b: any) =>
    String(a?.name ?? "").localeCompare(String(b?.name ?? ""), undefined, {
      sensitivity: "base",
      numeric: true,
    })
  );
};


// Fetch All card Length
export const fetchCardCount = async () => {
  const { count, error } = await supabase
    .from("cards")
    .select("*", { count: "exact", head: true });

  if (error) throw new Error(error.message);
  return count;
};


export const fetchAllUsersFromDB = async (): Promise<any[]> => {
  const { data, error } = await supabase
    .from("Users")
    .select(
      [
        "id",
        "name",
        "full_name",
        "display_name",
        "email",
        "created_at",
        "createdAt",
        "profileUrl",
        "avatar_url",
        "photo_url",
        "image",
        "image_base64",
        "user_metadata",
        "identity_data",
        "raw_user_meta_data",
        "provider",
        "auth_provider",
        "plan",
        "subscription_plan",
        "code",
        "isPremium",
        "premium_expires_at",
        "isBundle",
        "hasBundle",
        "bundle_expires_at",
        "bundleExpiresAt",
        "bundle_expiry",
        "bundle_expire_at",
      ].join(",")
    )
    .order("created_at", { ascending: false });
  if (error) throw new Error(error.message);
  return (data || []);
};

export const deleteUserById = async (id: number | string) => {
  const { error } = await supabase.from("Users").delete().eq("id", id);
  if (error) throw new Error(error.message);
  return id;
};

// Fetch all Orders from DB.
export const fetchAllOrders = async () => {
  const { data, error } = await supabase
    .from("orders")
    .select("id,session_id,user_name,user_email,created_at,card_size,status,amount")
    .order("created_at", { ascending: false });

  if (error) throw new Error(error.message);
  return data;
};

// Fetch all Orders Length.
export const fetchOrderCount = async () => {
  const { count, error } = await supabase
    .from("orders")
    .select("*", { count: "exact", head: true });

  if (error) throw new Error(error.message);
  return count;
};

// user orders 
export async function fetchMyOrders() {
  // ✅ get logged-in user (client-side)
  const { data: userRes, error: userErr } = await supabase.auth.getUser();
  if (userErr) throw new Error(userErr.message);

  const user = userRes?.user;
  if (!user?.id) throw new Error("Not authenticated");

  const { data, error } = await supabase
    .from("orders")
    .select(
      "id,user_id,session_id,payer_name,payer_email,currency,amount,status,preview_image,created_at"
    )
    .eq("user_id", user.id)
    .order("created_at", { ascending: false });

  if (error) throw new Error(error.message);
  return (data ?? []);
}

// Fetch All Blogs from Db
export const fetchAllBlogs = async () => {
  const { data, error } = await supabase
    .from("blogs")
    .select("id,title,created_at")
    .order("created_at", { ascending: false });

  if (error) {
    toast.error("Error fetching blogs:");
    return [];
  }

  return data || [];
};

export async function fetchBlogByParam(param: string): Promise<any | null> {
  if (!param) return null;

  // 1) If numeric: query by numeric id
  const isNumeric = /^[0-9]+$/.test(param);

  if (isNumeric) {
    const numericId = Number(param);
    const { data, error } = await supabase
      .from("blogs")
      .select("id,slug,title,content_html")
      .eq("id", numericId)
      .single();

    if (!error && data) return data;
    // if not found, fall through and try as slug/uuid just in case
  }

  // 2) Try id as string (uuid/text)
  {
    const { data, error } = await supabase
      .from("blogs")
      .select("id,slug,title,content_html")
      .eq("id", param)
      .single();

    if (!error && data) return data;
  }

  // 3) Try slug (recommended to have a unique index on blogs.slug)
  {
    const { data, error } = await supabase
      .from("blogs")
      .select("id,slug,title,content_html")
      .eq("slug", param)
      .single();

    if (!error && data) return data;
  }

  return null;
}

// export const fetchAllTempletDesigns = async () => {
//   const { data, error } = await supabaseAdmin
//     .from("templetDesign")
//     .select("*")

//   if (error) {
//     console.error("Supabase error:", {
//       message: error.message,
//       details: (error as any).details,
//       hint: (error as any).hint,
//       code: (error as any).code,
//     });
//     throw error;
//   }

//   return data ?? [];
// };

export const fetchAllTempletDesigns = async (): Promise<any[]> => {
  const baseSelect = `
      id,
      title,
      category,
      accessplan,
      img_url,
      created_at,
      description,
      sku,
      "subCategory",
      "subSubCategory",
      actualprice,
      a4price,
      a5price,
      usletter,
      a3price,
      halfusletter,
      ustabloid,
      saleprice,
      salea4price,
      salea5price,
      saleusletter,
      salea3price,
      salehalfusletter,
      saleustabloid
    `;

  const { data, error } = await supabase
    .from("templetDesign")
    .select(baseSelect)
    .order("created_at", { ascending: false });

  if (!error) return data || [];

  const message = String(error.message ?? "").toLowerCase();
  const isSchemaDrift =
    message.includes("column") ||
    message.includes("schema cache") ||
    message.includes("does not exist");

  if (!isSchemaDrift) {
    console.error("Templates fetch error:", error);
    throw error;
  }

  const fallbackSelect = `
      id,
      title,
      category,
      img_url,
      created_at,
      description,
      sku,
      "subCategory",
      "subSubCategory"
    `;

  const fallback = await supabase
    .from("templetDesign")
    .select(fallbackSelect)
    .order("created_at", { ascending: false });

  if (fallback.error) {
    console.error("Templates fallback fetch error:", fallback.error);
    throw fallback.error;
  }

  return fallback.data || [];
};


export const fetchTempletCardCount = async () => {
  const { count, error } = await supabaseAdmin
    .from("templetDesign")
    .select("*", { count: "exact", head: true });

  if (error) throw error;
  return count ?? 0;
};

export const fetchTempletDesignById = async (id: string) => {
  const { data, error } = await supabaseAdmin
    .from("templetDesign")
    .select("id, category, raw_stores, slides, created_at")
    .eq("id", id)
    .single();

  if (error) throw error;
  return data;
};

export const fetchTempletDesignFullById = async (id: string | number) => {
  const { data, error } = await supabaseAdmin
    .from("templetDesign")
    .select("*")
    .eq("id", id)
    .maybeSingle();

  if (error) throw error;
  return data ?? null;
};

/**
 * Public/editor full-row loader.
 *
 * Keep this as select("*") for one row: product schemas are currently not
 * identical across environments, and an explicit select containing one
 * unavailable optional column causes PostgREST to reject the complete query.
 */
export const fetchTempletProductById = async (id: string | number) => {
  const { data, error } = await supabase
    .from("templetDesign")
    // Commerce/modal payload only. Heavy editor JSON is fetched on demand.
    .select(`
      id,
      title,
      category,
      subCategory,
      subSubCategory,
      description,
      sku,
      accessplan,
      actualprice,
      a4price,
      a5price,
      a3price,
      halfusletter,
      usletter,
      ustabloid,
      saleprice,
      salea4price,
      salea5price,
      salea3price,
      salehalfusletter,
      saleusletter,
      saleustabloid
    `)
    .eq("id", id)
    .single();

  if (error) throw error;
  return data;
};

export const fetchTempletEditorPayloadById = async (id: string | number) => {
  const { data, error } = await supabase
    .from("templetDesign")
    .select("id,title,category,raw_stores,slides,config")
    .eq("id", id)
    .single();

  if (error) throw error;
  return data;
};

// ✅ Jab need ho tab (open/preview) raw_stores lao
export const fetchTempletRawStoresById = async (id: string | number) => {
  const { data, error } = await supabaseAdmin
    .from("templetDesign")
    .select("id, raw_stores")
    .eq("id", id)
    .single();

  if (error) throw error;
  return data;
};

// Fetch a user draft by card_id (uuid) to restore editor on reload
export const fetchDraftByCardId = async (cardId: string) => {
  const { data, error } = await supabase
    .from("draft")
    .select("card_id,cover_screenshot,title,category,description,layout,slide1,slide2,slide3,slide4,selected_size,prices,display_price,is_on_sale,updated_at,user_id")
    .eq("card_id", cardId)
    .maybeSingle();

  if (error) throw error;
  return data ?? null;
};

export async function fetchAllBundlesFromDB(): Promise<any> {
  const { data, error } = await supabase
    .from("bundles")
    .select("id,name,image_base64,main_category,sub_categories,sub_sub_categories,created_at")
    .order("created_at", { ascending: false });

  if (error) throw new Error(error.message);

  return (data ?? []).map((r: any) => ({
    id: r.id,
    name: r.name,
    image_base64: r.image_base64 ?? null,
    main_category: r.main_category ?? "",
    sub_categories: Array.isArray(r.sub_categories) ? r.sub_categories : [],
    sub_sub_categories: Array.isArray(r.sub_sub_categories) ? r.sub_sub_categories : [],
    created_at: r.created_at,
  }));
}

// Blogs-----------------------------
export async function saveBlog({
  title,
  content_html,
  meta = {},
}: {
  title: string;
  content_html: string;
  meta?: any['meta'];
}) {
  if (!title?.trim()) throw new Error('Title is required');
  if (!content_html?.trim()) throw new Error('HTML content is required');

  const { data, error } = await supabase
    .from('blogs')
    .insert([{ title, content_html, meta }])
    .select()
    .single();
  if (error) throw error;
  toast.success("Blogs is Added")
  return data;
}

// glue for your component
export async function submitBlog({
  title,
  html,
  meta,
}: {
  title: string;
  html: string;
  meta: { fontFamily?: string; defaultFontPx?: number; color?: string };
}) {
  return saveBlog({ title, content_html: html, meta });
}

export async function updateBlog(id: string, input: {
  title: string;
  content_html: string;
  meta?: any['meta'];
}): Promise<any> {
  const { data, error } = await supabase
    .from('blogs')
    .update({ title: input.title, content_html: input.content_html, meta: input.meta ?? {} })
    .eq('id', id)
    .select()
    .single();
  if (error) throw error;
  return data;
}

export async function deleteBlog(id: string): Promise<void> {
  const { error } = await supabase.from('blogs').delete().eq('id', id);
  if (error) throw error;
}

export async function fetchBlogById(id: string): Promise<any> {
  if (!id || typeof id !== 'string') throw new Error('fetchBlogById: id is required');

  const { data, error } = await supabase
    .from('blogs')
    .select('id,title,content_html,meta')
    .eq('id', id)
    .single();

  if (error) {
    // why: surface "not found" or SQL errors clearly
    throw new Error(error.message || 'Failed to fetch blog');
  }
  return data;
}


// For Video Toturial Adding
export async function saveTutorial(input: any): Promise<any> {
  const { data, error } = await supabase.from('tutorials').insert([input]).select().single();
  toast.success("Toturial is save successfully")
  if (error) throw new Error(error.message || 'Failed to save tutorial');
  return data;
}

/** Update */
export async function updateTutorial(id: string, input: any): Promise<any> {
  const { data, error } = await supabase
    .from('tutorials')
    .update(input)
    .eq('id', id)
    .select()
    .single();
  toast.success("Updated Toturial is Successfully ")
  if (error) throw new Error(error.message || 'Failed to update tutorial');
  return data as any;
}

/** Delete */
export async function deleteTutorial(id: string): Promise<void> {
  const { error } = await supabase.from('tutorials').delete().eq('id', id);
  if (error) throw new Error(error.message || 'Failed to delete tutorial');
}

// (Optional) fetchAll
export async function fetchAllTutorials(): Promise<any[]> {
  const { data, error } = await supabase
    .from('tutorials')
    .select('id,title,youtube_url,thumbnail_base64,created_at')
    .order('created_at', { ascending: false });
  if (error) throw new Error(error.message || 'Failed to fetch tutorials');
  return (data ?? []) as any[];
}

export async function fileToBase64Url(file: File): Promise<string> {
  return await new Promise((res, rej) => {
    const reader = new FileReader();
    reader.onload = () => res(reader.result as string);
    reader.onerror = rej;
    reader.readAsDataURL(file);
  });
}
