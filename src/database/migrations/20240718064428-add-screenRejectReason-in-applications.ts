'use strict';

/** @type {import('sequelize-cli').Migration} */
module.exports = {
  up: async (queryInterface: any, Sequelize: any) => {
    //add screenRejectReason in applications
    await queryInterface.addColumn('Applications', 'screenRejectReason', {
      type: Sequelize.TEXT,
      allowNull: true,
    });
  },

  down: async (queryInterface: any, Sequelize: any) => {
    //remove screenRejectReason in applications
    await queryInterface.removeColumn('Applications', 'screenRejectReason');
  },
};
