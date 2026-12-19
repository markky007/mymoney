"use client";
import { SectionHead } from "./ui/presentation";
import { useEffect, useState } from "react";
import { api, decimal } from "@/lib/client/api";
import { formatMonth } from "@/lib/domain/calendar";
import { formatMoney, parseMoney } from "@/lib/domain/money";
import { DiscardDialog, Form, Loading, Modal, MoneyInput, Notice, useExit, useMutation } from "./ui/controls";
import { useDesktop } from "./ui/use-desktop";
type Snapshot = { month: string; valueSatang: number; note: string };
export function SnapshotForm({
  month,
  onDirty,
  onSaved,
}: {
  month: string;
  onDirty: (dirty: boolean) => void;
  onSaved?: () => void;
}) {
  const [state, setState] = useState<{ data: Snapshot | null } | null>(null),
    [error, setError] = useState("");
  const [amount, setAmount] = useState(""),
    [note, setNote] = useState("");
  const [retry, setRetry] = useState(0),
    mutation = useMutation(),
    desktop = useDesktop(),
    [open, setOpen] = useState(false),
    [changed, setChanged] = useState(false),
    [discarding, setDiscarding] = useState(false),
    { closing, exit, reset } = useExit();
  // Phones: a summary card plus a sheet, so the long form is not stacked under the charts.
  function closeSheet() {
    if (changed) setDiscarding(true);
    else exit();
  }
  function dirty() {
    setChanged(true);
    onDirty(true);
  }
  useEffect(() => {
    const controller = new AbortController();
    void api<Snapshot | null>(`/months/${month}/snapshot`, {
      signal: controller.signal,
    })
      .then((data) => {
        if (!controller.signal.aborted) {
          setState({ data });
          setAmount(data ? decimal(data.valueSatang) : "");
          setNote(data?.note ?? "");
          setError("");
        }
      })
      .catch((error) => {
        if (!controller.signal.aborted) setError(error.message);
      });
    return () => controller.abort();
  }, [month, retry]);
  const form = (
          <Form
            submit={() =>
              mutation.run(
                `/months/${month}/snapshot`,
                "PUT",
                { valueSatang: parseMoney(amount), note },
                async () => {
                  setState({
                    data: { month, valueSatang: parseMoney(amount), note },
                  });
                  onDirty(false);
                  setChanged(false);
                  if (!desktop) exit();
                  onSaved?.();
                },
              )
            }
          >
            <MoneyInput
              label="มูลค่าพอร์ต (บาท)"
              value={amount}
              disabled={mutation.pending}
              onChange={(value) => {
                setAmount(value);
                dirty();
              }}
            />
            <label>
              โน้ต
              <textarea
                value={note}
                disabled={mutation.pending}
                onChange={(event) => {
                  setNote(event.target.value);
                  dirty();
                }}
              />
            </label>
            {mutation.error && <Notice error>{mutation.error}</Notice>}
            <div className="actions">
              <button className="primary" disabled={mutation.pending}>
                {mutation.pending ? "กำลังบันทึก…" : "บันทึกมูลค่าพอร์ต"}
              </button>
            </div>
          </Form>
  );
  return (
    <section className="surface settings-form snapshot-form">
      <SectionHead title={<>มูลค่าพอร์ต · {formatMonth(month)}</>} description="มูลค่ารวมเงินเก็บและเงินลงทุน ณ สิ้นเดือน (บาท) แยกจากยอดเก็บ/ลงทุนที่บันทึกระหว่างเดือน" />
      {error ? (
        <Notice error>
          {error}
          <button onClick={() => setRetry(retry + 1)}>ลองอีกครั้ง</button>
        </Notice>
      ) : !state ? (
        <Loading layout="form" />
      ) : (
        <>
          <Notice>
            {state.data
              ? `บันทึกไว้ ${formatMoney(state.data.valueSatang)} บาท`
              : "ยังไม่ได้บันทึกมูลค่าพอร์ตเดือนนี้"}
          </Notice>
          {desktop ? form : <button type="button" onClick={() => setOpen(true)}>{state.data ? "แก้ไขมูลค่าพอร์ต" : "ตั้งมูลค่าพอร์ต"}</button>}
        </>
      )}
      {open && !desktop && (
        <Modal title="มูลค่าพอร์ต" panel closing={closing} pending={mutation.pending} onClose={closeSheet}
          onExited={() => { setOpen(false); setChanged(false); onDirty(false); reset(); }}>
          {form}
        </Modal>
      )}
      {discarding && <DiscardDialog onClose={() => setDiscarding(false)} onDiscard={() => { setDiscarding(false); exit(); }} />}
    </section>
  );
}
