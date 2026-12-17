import {useState} from "react";

const RecentActivity = ({ activities }) => {
  const [all,setAll]=useState(false);
  return (
    <div className="recent-activity-card">
      <div className="recent-activity">

        <div className="recent-activity-header">
          <h2 className="recent-activity-title">
            Recent Activity
          </h2>

          {activities.length > 3 && <button className="view-all-activity" onClick={()=>setAll(!all)}>{all?"Show less":"View all activity"}</button>}
        </div>

        <div className="activity-list">
          {(all?activities:activities.slice(0,3)).map((activity) => (
            <div className="activity-item" key={activity.id}>

              <div className={`activity-icon ${activity.status}`}>
                {activity.status === "completed" ? "✓" : "◷"}
              </div>

              <div className="activity-content">
                <p className="activity-name">
                  {activity.title}
                </p>

                <p className="activity-date">
                  {activity.date}
                </p>
              </div>

              {activity.badge && (
                <span className="activity-status">
                  {activity.badge}
                </span>
              )}

            </div>
          ))}
        </div>

      </div>
    </div>
  );
};

export default RecentActivity;
