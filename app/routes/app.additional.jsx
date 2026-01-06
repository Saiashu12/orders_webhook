import { authenticate } from "../shopify.server";
import { useLoaderData } from "react-router";
import db from "../db.server";

export async function loader({ request }) {
  const { admin } = await authenticate.admin(request);
  const orders = await db.order.findMany();
  const ids = orders
    .map((order) => {
      if (!order.id) return null;
      return `gid://shopify/Order/${order.id}`;
    })
    .filter(Boolean);
  if (ids.length === 0) {
    return { orders, ordersDetails: [] };
  }
  const response = await admin.graphql(
    `
    query OrdersByIds($ids: [ID!]!) {
      nodes(ids: $ids) {
      id
      ... on Order {
        id
        name
        totalPriceSet {
          presentmentMoney {
            amount
            currencyCode
            }
          }
          lineItems(first: 10) {
          nodes {
              id
              name
            }
          }
        }
      }
    }
  `,
    {
      variables: {
        ids,
      },
    },
  );
  const json = await response.json();
  const ordersDetails = json.data?.nodes;
  return { orders, ordersDetails };
}

export default function AdditionalPage() {
  const { orders, ordersDetails } = useLoaderData();

  console.log("DB orders:", orders);
  console.log("Shopify order details:", ordersDetails);

  return (
    <div>
      <h1>Additional Page</h1>
      <h2>Orders from DB</h2>

      <h2>Orders from Shopify (details)</h2>
      <table>
        <thead>
          <tr>
            <th>Order Name</th>
            <th>Line Items</th>
            <th>Total Price</th>
          </tr>
        </thead>
        <tbody>
          {ordersDetails.map((order) => (
            <tr key={order.id}>
              <td>{order.name}</td>
              <td>{order.lineItems.nodes.length}</td>
              <td>
                {order.totalPriceSet.presentmentMoney.amount}{" "}
                {order.totalPriceSet.presentmentMoney.currencyCode}
              </td>
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}
