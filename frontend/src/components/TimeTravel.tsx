import "../index.css";
import React, { forwardRef } from "react";
import { addWeeks, getISOWeek } from "date-fns";
import DatePicker from "react-datepicker";
import "react-datepicker/dist/react-datepicker.css";
import left from "../icons/caret-left-fill.svg";
import right from "../icons/caret-right-fill.svg";
import { isWeekday } from "../utils";
import { enGB } from "date-fns/locale/en-GB";

export const TimeTravel = ({
  weekTravelDay,
  onWeekTravel,
  currentWeekArray,
}: {
  weekTravelDay: Date;
  onWeekTravel: (newDay: Date) => void;
  currentWeekArray: Date[];
}) => {
  const currentWeek = getISOWeek(weekTravelDay);

  const handleDateChange = (dates: [Date | null, Date | null]) => {
    if (dates[0]) onWeekTravel(dates[0]);
  };

  const previousWeeksClickHandle = () => onWeekTravel(addWeeks(weekTravelDay, -1));
  const nextWeeksClickHandle = () => onWeekTravel(addWeeks(weekTravelDay, 1));

  // Date picker
  const CustomDatePickerInput = forwardRef<
    HTMLButtonElement,
    { onClick?: React.MouseEventHandler<HTMLButtonElement> }
  >(({ onClick }, ref) => (
    <button onClick={onClick} className="week-button" ref={ref}>
      <svg
        xmlns="http://www.w3.org/2000/svg"
        width="16"
        height="16"
        fill="currentColor"
        viewBox="0 0 16 16"
      >
        <path d="M11 6.5a.5.5 0 0 1 .5-.5h1a.5.5 0 0 1 .5.5v1a.5.5 0 0 1-.5.5h-1a.5.5 0 0 1-.5-.5v-1zm-3 0a.5.5 0 0 1 .5-.5h1a.5.5 0 0 1 .5.5v1a.5.5 0 0 1-.5.5h-1a.5.5 0 0 1-.5-.5v-1zm-5 3a.5.5 0 0 1 .5-.5h1a.5.5 0 0 1 .5.5v1a.5.5 0 0 1-.5.5h-1a.5.5 0 0 1-.5-.5v-1zm3 0a.5.5 0 0 1 .5-.5h1a.5.5 0 0 1 .5.5v1a.5.5 0 0 1-.5.5h-1a.5.5 0 0 1-.5-.5v-1z" />
        <path d="M3.5 0a.5.5 0 0 1 .5.5V1h8V.5a.5.5 0 0 1 1 0V1h1a2 2 0 0 1 2 2v11a2 2 0 0 1-2 2H2a2 2 0 0 1-2-2V3a2 2 0 0 1 2-2h1V.5a.5.5 0 0 1 .5-.5zM1 4v10a1 1 0 0 0 1 1h12a1 1 0 0 0 1-1V4H1z" />
      </svg>
      Week {`${currentWeek}`}
    </button>
  ));

  // The calculated time-travel section
  return (
    <div className="time-travel">
      <button onClick={previousWeeksClickHandle} className="week-arrow-button">
        <img src={left} alt="switch to previous week" className="week-arrow" />
      </button>
      <DatePicker
        onChange={(date) => handleDateChange(date)}
        showWeekNumbers
        filterDate={isWeekday}
        customInput={<CustomDatePickerInput />}
        startDate={currentWeekArray[0]}
        endDate={currentWeekArray[4]}
        selectsRange
        showYearDropdown
        todayButton="Today"
        locale={enGB}
      />
      <button onClick={nextWeeksClickHandle} className="week-arrow-button">
        <img src={right} alt="switch to next week" className="week-arrow" />
      </button>
    </div>
  );
};
