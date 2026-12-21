"use client";

import { CatalogPageShell } from "@/components";
import { AuthContext } from "@/auth";
import { withLogin } from "@/auth/hooks/withLogin";
import { SibscribeContext } from "@/subscribe/context";
import { readSeatSnapshot } from "@/subscribe/components/SubscribeTariffs/tariffs";
import type { TSubscriptionBilling } from "@/subscribe/types";
import { T } from "@/i18n/T";
import { Button, Image } from "@nextui-org/react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { useContext } from "react";
import Dino from "@/assets/images/dino.gif";
import { MarathonCover } from "./components/MarathonCover";
import { useMarathonList } from "./hooks/useMarathonApi";

const accessLabel = (mode?: string) =>
  mode === "open_link" ? "По ссылке" : "Только email из списка";

export default function MarathonsPage() {
  withLogin();
  const router = useRouter();
  const { profile, authIsLoading } = useContext(AuthContext);
  const { subscription } = useContext(SibscribeContext) as {
    subscription?: TSubscriptionBilling;
  };
  const seats = readSeatSnapshot(subscription);
  const isTeacher =
    !profile?.isStudent &&
    (Number(profile?.role_id) === 1 || Number(profile?.role_id) === 2);
  const listQuery = useMarathonList(!authIsLoading && isTeacher);

  if (authIsLoading) {
    return (
      <CatalogPageShell title={<T k="marathons.titlePage" defaultText="Марафоны" />}>
        <div className="flex h-[400px] items-center justify-center">
          <Image src={Dino.src} alt="" width={120} height={120} />
        </div>
      </CatalogPageShell>
    );
  }

  if (!isTeacher) {
    return (
      <CatalogPageShell title={<T k="marathons.titlePage" defaultText="Марафоны" />}>
        <p className="text-center">
          <T
            k="marathons.teachersOnly"
            defaultText="Раздел марафонов доступен учителю"
          />
        </p>
      </CatalogPageShell>
    );
  }

  const marathons = listQuery.data || [];
  const marathonUsed = seats.marathonCount ?? 0;
  const liveUsed = seats.liveCount;

  return (
    <CatalogPageShell
      title={<T k="marathons.titlePage" defaultText="Марафоны" />}
      subtitle={
        <T
          k="marathons.subtitle"
          defaultText="Создайте поток и поделитесь ссылкой с участниками"
        />
      }
    >
      <div className="mx-auto flex w-full max-w-[720px] flex-col gap-1 text-center text-sm text-default-500">
        {liveUsed != null && (
          <p>
            <T
              k="marathons.liveSeats"
              defaultText="Онлайн-ученики: {{used}} / {{limit}}"
              values={{ used: liveUsed, limit: seats.liveLimit }}
            />
          </p>
        )}
        <p>
          <T
            k="marathons.marathonSeats"
            defaultText="Участники марафонов: {{used}} / {{limit}}"
            values={{ used: marathonUsed, limit: seats.marathonLimit }}
          />
        </p>
      </div>
      <div className="flex justify-center">
        <Button color="primary" onPress={() => router.push("/marathons/new")}>
          <T k="marathons.create" defaultText="Создать марафон" />
        </Button>
      </div>
      {listQuery.isLoading ? (
        <div className="flex h-[240px] items-center justify-center">
          <Image src={Dino.src} alt="" width={120} height={120} />
        </div>
      ) : (
        <div className="grid gap-4 md:grid-cols-2 xl:grid-cols-3">
          {marathons.map((item) => {
            const active =
              item.is_active !== false && item.is_active !== 0;
            const count =
              item.active_participant_count ?? item.participant_count;
            return (
              <Link
                key={item.id}
                href={`/marathons/${item.id}`}
                className="overflow-hidden rounded-[20px] bg-brand-gray"
              >
                <MarathonCover
                  marathon={item}
                  className="h-40 w-full object-cover"
                />
                <div className="flex flex-col gap-1 p-4">
                  <p className="font-bold">{item.title}</p>
                  <p className="text-sm text-default-500">
                    <T
                      k={
                        item.access_mode === "open_link"
                          ? "marathons.accessOpenShort"
                          : "marathons.accessAllowlistShort"
                      }
                      defaultText={accessLabel(item.access_mode)}
                    />
                    {" · "}
                    {active ? (
                      <T k="marathons.active" defaultText="Активен" />
                    ) : (
                      <T k="marathons.inactive" defaultText="Отключён" />
                    )}
                  </p>
                  {count != null && (
                    <p className="text-sm text-default-500">
                      <T
                        k="marathons.activeCount"
                        defaultText="Активных участников: {{count}}"
                        values={{ count }}
                      />
                    </p>
                  )}
                </div>
              </Link>
            );
          })}
        </div>
      )}
      {!listQuery.isLoading && !marathons.length && (
        <p className="text-center text-default-500">
          <T k="marathons.empty" defaultText="Пока нет марафонов" />
        </p>
      )}
    </CatalogPageShell>
  );
}
