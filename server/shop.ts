import {
  adminSummary,
  changeAccountPassword,
  changeAvatar,
  archiveProduct,
  deleteProduct,
  demandForecast,
  listAdminProducts,
  endSession,
  listAdminOrders,
  listCustomers,
  listOrdersForUser,
  listProducts,
  loginAccount,
  loginGoogle,
  placeOrder,
  cancelOrder,
  setOrderStatus,
  signupAccount,
  verifyEmailCode,
  signedInEmails,
  beginOwnerPasswordReset,
  saveOwnerPassword,
  updateProduct,
  createProduct,
  userForToken,
  saveCustomDraft,
  listMyCustomDrafts,
  listAdminCustomDrafts,
  priceCustomDraft,
  useCustomDraft,
  type StoredOrderItem,
} from "./db.js";
import { answerShop } from "./assistant.js";
import { deleteCoupon, deleteDeal, listAdminDeals, listCoupons, listVisibleDeals, lookupCoupon, saveCoupon, saveDeal, setDealArchived, type DealDraft } from "./offers.js";
import { emailCoupon, emailDeal, emailOrderReceipt, emailOrderStatus } from "./offerMail.js";

export type ShopRequest = {
  method?: string;
  url?: string;
  action?: string;
  authorization?: string;
  body?: Record<string, unknown>;
};

function salesPeriodOf(url?: string) {
  const value = new URLSearchParams(url?.split("?")[1] ?? "").get("period");
  if (value === "today" || value === "week" || value === "month" || value === "year") return value;
  return "month" as const;
}

function tokenFrom(authorization?: string) {
  const match = authorization?.match(/^Bearer\s+(.+)$/i);
  return match?.[1]?.trim() ?? "";
}

function actionOf(request: ShopRequest) {
  const fromBody = typeof request.body?.action === "string" ? request.body.action : "";
  if (fromBody) return fromBody;
  const query = request.url?.split("?")[1] ?? "";
  return new URLSearchParams(query).get("action") ?? "";
}

export async function handleShop(request: ShopRequest): Promise<{ status: number; body: unknown }> {
  const action = actionOf(request);
  const token = tokenFrom(request.authorization);
  const body = request.body ?? {};
  const method = request.method ?? "GET";

  if (method === "GET" && action === "products") {
    return { status: 200, body: { products: listProducts() } };
  }

  if (method === "GET" && action === "admin-products") {
    const result = listAdminProducts(token);
    if ("error" in result) return { status: result.status, body: { error: result.error } };
    return { status: 200, body: result };
  }

  if (method === "GET" && action === "deals") {
    return { status: 200, body: { deals: listVisibleDeals() } };
  }

  if (method === "GET" && action === "admin-offers") {
    const gate = adminSummary(token);
    if ("error" in gate) return { status: gate.status ?? 403, body: { error: gate.error } };
    return { status: 200, body: { coupons: listCoupons(), deals: listAdminDeals() } };
  }

  if (method === "GET" && action === "me") {
    const user = userForToken(token);
    if (!user) return { status: 401, body: { error: "Not logged in." } };
    return { status: 200, body: { user } };
  }

  if (method === "GET" && action === "orders") {
    const user = userForToken(token);
    if (!user) return { status: 401, body: { error: "Not logged in." } };
    return { status: 200, body: { orders: listOrdersForUser(user.id) } };
  }

  if (method === "GET" && action === "admin") {
    const summary = adminSummary(token);
    if ("error" in summary) return { status: summary.status ?? 403, body: { error: summary.error } };
    return { status: 200, body: summary };
  }

  if (method === "GET" && action === "admin-orders") {
    const result = listAdminOrders(token);
    if ("error" in result) return { status: result.status, body: { error: result.error } };
    return { status: 200, body: result };
  }

  if (method === "GET" && action === "admin-customers") {
    const result = listCustomers(token);
    if ("error" in result) return { status: result.status, body: { error: result.error } };
    return { status: 200, body: result };
  }

  if (method === "GET" && action === "custom-drafts") {
    const result = listMyCustomDrafts(token);
    if ("error" in result) return { status: result.status, body: { error: result.error } };
    return { status: 200, body: result };
  }

  if (method === "POST" && action === "save-custom-draft") {
    const result = saveCustomDraft(token, body.details);
    if ("error" in result) return { status: result.status, body: { error: result.error } };
    return { status: 200, body: result };
  }

  if (method === "POST" && action === "use-custom-draft") {
    const result = useCustomDraft(token, typeof body.id === "string" ? body.id : "");
    if ("error" in result) return { status: result.status, body: { error: result.error } };
    return { status: 200, body: result };
  }

  if (method === "GET" && action === "admin-custom-drafts") {
    const result = listAdminCustomDrafts(token);
    if ("error" in result) return { status: result.status, body: { error: result.error } };
    return { status: 200, body: result };
  }

  if (method === "POST" && action === "price-custom-draft") {
    const result = priceCustomDraft(token, typeof body.id === "string" ? body.id : "", Number(body.price), body.note);
    if ("error" in result) return { status: result.status, body: { error: result.error } };
    return { status: 200, body: result };
  }

  if (method === "GET" && action === "forecast") {
    const period = salesPeriodOf(request.url);
    const result = demandForecast(token, period);
    if ("error" in result) return { status: result.status, body: { error: result.error } };
    return { status: 200, body: { ...result, insightSource: "shop" } };
  }

  if (method !== "POST") return { status: 405, body: { error: "Method not allowed." } };

  if (action === "signup") {
    const result = await signupAccount(String(body.name ?? ""), String(body.email ?? ""), String(body.password ?? ""));
    if ("error" in result) return { status: 400, body: result };
    return { status: 200, body: result };
  }

  if (action === "login") {
    const result = await loginAccount(String(body.email ?? ""), String(body.password ?? ""));
    if ("error" in result) return { status: 400, body: result };
    return { status: 200, body: result };
  }

  if (action === "verify-email") {
    const result = verifyEmailCode(String(body.email ?? ""), String(body.code ?? ""));
    if ("error" in result) return { status: 400, body: result };
    return { status: 200, body: result };
  }

  if (action === "owner-password-code") {
    const result = await beginOwnerPasswordReset(String(body.email ?? ""));
    if ("error" in result) return { status: 400, body: result };
    return { status: 200, body: result };
  }

  if (action === "owner-password-save") {
    const result = saveOwnerPassword(String(body.email ?? ""), String(body.code ?? ""), String(body.password ?? ""));
    if ("error" in result) return { status: 400, body: result };
    return { status: 200, body: result };
  }

  if (action === "google") {
    const result = await loginGoogle(String(body.accessToken ?? ""));
    if ("error" in result) return { status: 400, body: result };
    return { status: 200, body: result };
  }

  if (action === "logout") {
    endSession(token);
    return { status: 200, body: { ok: true } };
  }

  if (action === "password") {
    const result = changeAccountPassword(token, String(body.current ?? ""), String(body.next ?? ""));
    if ("error" in result) return { status: 400, body: result };
    return { status: 200, body: result };
  }

  if (action === "avatar") {
    const result = changeAvatar(token, String(body.uri ?? ""));
    if ("error" in result) return { status: 400, body: result };
    return { status: 200, body: result };
  }

  if (action === "update-product") {
    const result = updateProduct(token, {
      id: typeof body.id === "string" ? body.id : "",
      name: typeof body.name === "string" ? body.name : "",
      category: typeof body.category === "string" ? body.category : "",
      price: Number(body.price),
      stock: Number(body.stock),
      description: typeof body.description === "string" ? body.description : "",
      details: Array.isArray(body.details) ? body.details.map((item) => String(item)) : undefined,
    });
    if ("error" in result) return { status: result.status ?? 400, body: { error: result.error } };
    return { status: 200, body: result };
  }

  if (action === "add-product") {
    const result = createProduct(token, {
      name: typeof body.name === "string" ? body.name : "",
      category: typeof body.category === "string" ? body.category : "",
      price: Number(body.price),
      stock: Number(body.stock),
      description: typeof body.description === "string" ? body.description : "",
      details: Array.isArray(body.details) ? body.details.map((item) => String(item)) : [],
    });
    if ("error" in result) return { status: result.status ?? 400, body: { error: result.error } };
    return { status: 200, body: result };
  }

  if (action === "archive-product") {
    const result = archiveProduct(token, typeof body.id === "string" ? body.id : "", body.archived === true);
    if ("error" in result) return { status: result.status ?? 400, body: { error: result.error } };
    return { status: 200, body: result };
  }

  if (action === "delete-product") {
    const result = deleteProduct(token, typeof body.id === "string" ? body.id : "");
    if ("error" in result) return { status: result.status ?? 400, body: { error: result.error } };
    return { status: 200, body: result };
  }

  if (action === "check-coupon") {
    const coupon = lookupCoupon(typeof body.code === "string" ? body.code : "");
    if (!coupon) return { status: 400, body: { error: "That coupon code is not valid." } };
    return { status: 200, body: { coupon } };
  }

  if (action === "save-coupon" || action === "delete-coupon" || action === "save-deal" || action === "delete-deal" || action === "archive-deal") {
    const gate = adminSummary(token);
    if ("error" in gate) return { status: gate.status ?? 403, body: { error: gate.error } };
  }

  if (action === "save-coupon") {
    const result = saveCoupon({
      code: typeof body.code === "string" ? body.code : "",
      percent: Number(body.percent),
      active: body.active !== false,
    });
    if ("error" in result) return { status: 400, body: result };
    const mail = result.announce ? await emailCoupon(result.coupon, result.announce === "updated", signedInEmails()) : null;
    return { status: 200, body: { ...result, mailed: Boolean(mail && mail.sent > 0), mailNote: mail?.note ?? "" } };
  }

  if (action === "delete-coupon") {
    const result = deleteCoupon(typeof body.code === "string" ? body.code : "");
    if ("error" in result) return { status: 400, body: result };
    return { status: 200, body: result };
  }

  if (action === "save-deal") {
    const result = saveDeal(body as DealDraft);
    if ("error" in result) return { status: 400, body: result };
    const mail = result.announce
      ? await emailDeal(
          {
            id: result.deal.id,
            title: result.deal.title,
            badge: result.deal.badge,
            summary: result.deal.summary,
            price: result.deal.price,
          },
          result.announce === "updated",
          signedInEmails(),
        )
      : null;
    return { status: 200, body: { ...result, mailed: Boolean(mail && mail.sent > 0), mailNote: mail?.note ?? "" } };
  }

  if (action === "archive-deal") {
    const result = setDealArchived(typeof body.id === "string" ? body.id : "", body.archived === true);
    if ("error" in result) return { status: 400, body: result };
    if (!result.visible) return { status: 200, body: { ...result, mailed: false, mailNote: "" } };
    const deal = listAdminDeals().find((item) => item.id === result.id);
    const mail = deal
      ? await emailDeal(
          { id: deal.id, title: deal.title, badge: deal.badge, summary: deal.summary, price: deal.price },
          false,
          signedInEmails(),
        )
      : null;
    return { status: 200, body: { ...result, mailed: Boolean(mail && mail.sent > 0), mailNote: mail?.note ?? "" } };
  }

  if (action === "delete-deal") {
    const result = deleteDeal(typeof body.id === "string" ? body.id : "");
    if ("error" in result) return { status: 400, body: result };
    return { status: 200, body: result };
  }

  if (action === "cancel-order") {
    const result = cancelOrder(token, typeof body.id === "string" ? body.id : "");
    if ("error" in result) return { status: 400, body: result };
    const buyer = userForToken(token);
    const mailNote = buyer ? await emailOrderStatus(buyer.email, { id: result.order.id, status: "cancelled" }) : "";
    return { status: 200, body: { ...result, mailNote } };
  }


  if (action === "order-status") {
    const result = setOrderStatus(token, typeof body.id === "string" ? body.id : "", typeof body.status === "string" ? body.status : "");
    if ("error" in result) return { status: result.status ?? 400, body: { error: result.error } };
    const mailNote = result.changed ? await emailOrderStatus(result.order.email, { id: result.order.id, status: result.order.status }) : "";
    return { status: 200, body: { order: result.order, mailNote } };
  }

  if (action === "ask") {
    const result = await answerShop(process.env.GEMINI_API_KEY ?? "", token, body.messages, body.language, body.purpose);
    if ("error" in result) return { status: 400, body: result };
    return { status: 200, body: result };
  }

  if (action === "place-order") {
    const order = (body.order ?? {}) as {
      id?: string;
      items?: StoredOrderItem[];
      couponCode?: string;
      paymentMethod?: string;
      paymentProof?: string;
      deliveryName?: string;
      deliveryEmail?: string;
      deliveryPhone?: string;
      deliveryAddress?: string;
      deliveryCity?: string;
      deliveryPostalCode?: string;
      placedAt?: string;
    };
    const result = placeOrder(token, order);
    if ("error" in result) return { status: 400, body: result };
    const buyer = userForToken(token);
    if (buyer) {
      await emailOrderReceipt(buyer.email, {
        id: result.order.id,
        total: `Rs ${result.order.total.toLocaleString("en-PK")}`,
        lines: result.order.items.map((item) => `${item.name} x${item.quantity}`),
      });
    }
    return { status: 200, body: result };
  }

  return { status: 404, body: { error: "Unknown request." } };
}
