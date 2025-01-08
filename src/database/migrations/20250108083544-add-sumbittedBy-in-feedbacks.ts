'use strict';

/** @type {import('sequelize-cli').Migration} */
module.exports = {
  up: async (queryInterface: any, Sequelize: any) => {
    //add submittedBy in feedbacks
    await queryInterface.addColumn('Feedbacks', 'submittedBy', {
      type: Sequelize.STRING,
      allowNull: true,
    });
    await queryInterface.sequelize.query(`UPDATE "Feedbacks"
SET "submittedBy" = "updatedBy"
WHERE "feedbackStatus" IN ('APPROVED', 'REJECTED');
`);
  },

  down: async (queryInterface: any, Sequelize: any) => {
    //remove submittedBy from feedbacks
    await queryInterface.removeColumn('Feedbacks', 'submittedBy');
  },
};
