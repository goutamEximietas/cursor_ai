'use strict';

module.exports = {
  up: async (queryInterface: any, Sequelize: any) => {
    await queryInterface.addColumn(
      'Applications',
      'conversationalRecruiterRemark',
      {
        type: Sequelize.JSONB,
        allowNull: false,
        defaultValue: [],
      },
    );

    const [results] = await queryInterface.sequelize.query(
      `SELECT "applicationID", "recruiterRemark" FROM "Applications";`,
    );
    const currentTimestamp = new Date().toISOString();

    for (const row of results) {
      const transformedValue = row.recruiterRemark
        ? [
            {
              message: row.recruiterRemark,
              createdBy: 'migrators@eximietas.design',
              timeStamp: currentTimestamp,
            },
          ]
        : null;

      if (transformedValue) {
        const serializedValue = JSON.stringify(transformedValue);
        await queryInterface.sequelize.query(
          `UPDATE "Applications" SET "conversationalRecruiterRemark" = :newValue WHERE "applicationID" = :applicationID;`,
          {
            replacements: {
              newValue: serializedValue,
              applicationID: row.applicationID,
            },
          },
        );
      }
    }
  },

  down: async (queryInterface: any, Sequelize: any) => {
    await queryInterface.removeColumn(
      'Applications',
      'conversationalRecruiterRemark',
    );
  },
};
